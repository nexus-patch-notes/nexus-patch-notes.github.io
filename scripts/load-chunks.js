(function () {
    const list = document.querySelector(".panels-list[data-chunks]");
    const names = list && list.dataset.chunkNames ? list.dataset.chunkNames.split(",") : [];
    const total = names.length;
    if (!list || total === 0) return;

    const folder = list.dataset.chunksFolder;
    const sentinel = document.getElementById("load-more-sentinel");
    const mapElement = document.getElementById("patch-chunk-map");
    const chunkOf = mapElement ? JSON.parse(mapElement.textContent) : {};

    const BACKGROUND_DELAY = 2000; // ms to wait after the page has loaded
    const BACKGROUND_INTERVAL = 1000; // ms between background chunks

    const requests = {};
    let next = 1;
    let queue = Promise.resolve();
    let observer = null;

    list.dataset.loaded = "0";

    // Starts downloading a chunk (once) without adding it to the page.
    function request(index) {
        if (!requests[index]) {
            requests[index] = fetch(folder + "/" + names[index] + ".html").then((response) => {
                if (!response.ok) throw new Error(response.status);
                return response.text();
            });
            requests[index].catch(() => delete requests[index]); // Allow a retry.
        }
        return requests[index];
    }

    // Loads chunks (one per year, newest first) up to and including chunk number n.
    // Calls are queued, so scrolling and permalinks never load the same chunk twice.
    function loadUpTo(n) {
        queue = queue.then(async () => {
            while (next <= Math.min(n, total)) {
                let html;
                try {
                    html = await request(next - 1);
                } catch (error) {
                    break;
                }

                const template = document.createElement("template");
                template.innerHTML = html;
                const panels = Array.from(template.content.children);
                list.appendChild(template.content);
                list.dataset.loaded = String(next);
                next++;

                // Lets other scripts (filters, details toggle) handle the new panels.
                document.dispatchEvent(new CustomEvent("patches-loaded", { detail: { panels } }));
            }
            watchSentinel();
        });
        return queue;
    }

    // The sentinel sits after the list and is always rendered, even when the
    // Patch Type filters hide every loaded panel. A new observer reports the
    // sentinel's current state right away, so loading continues until it is
    // out of range or there is nothing left to load.
    function watchSentinel() {
        if (observer) observer.disconnect();
        observer = null;

        if (next > total) {
            if (sentinel) sentinel.remove();
            return;
        }
        if (!sentinel) return;

        observer = new IntersectionObserver(
            (entries) => {
                if (entries[entries.length - 1].isIntersecting) loadUpTo(next);
            },
            { rootMargin: "1500px" }
        );
        observer.observe(sentinel);
    }

    // Once the page is ready, quietly load the remaining chunks one by one, so
    // everything ends up in the page without slowing down the first view.
    async function loadInBackground() {
        if (next > total) return;

        const before = next;
        await loadUpTo(next);
        if (next === before) return; // Download failed: stop instead of retrying forever.

        setTimeout(scheduleBackgroundLoad, BACKGROUND_INTERVAL);
    }

    function scheduleBackgroundLoad() {
        if ("requestIdleCallback" in window) {
            requestIdleCallback(loadInBackground, { timeout: 3000 });
        } else {
            loadInBackground();
        }
    }

    // Permalinks such as #patch2024-01-01 may point to a panel that is not loaded yet.
    async function goToHash() {
        const id = decodeURIComponent(location.hash.slice(1));
        if (!id || document.getElementById(id) || !(id in chunkOf)) return;

        await loadUpTo(names.indexOf(chunkOf[id]) + 1);

        const target = document.getElementById(id);
        if (target) target.scrollIntoView();
    }

    // In-page search only sees what is loaded, so everything has to be in the
    // page when the visitor searches. Chunks are downloaded in parallel and
    // then added in order.
    function loadEverything() {
        names.forEach((_, index) => request(index).catch(() => {}));
        return loadUpTo(total);
    }

    // Desktop: load everything when the visitor starts searching. The shortcut
    // itself is left alone.
    window.addEventListener("keydown", (event) => {
        const isFind = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "f";
        if (!isFind && event.key !== "F3") return;
        loadEverything();
    });

    // Mobile: "Find in page" opens from the browser menu and fires no event the
    // page can listen to. So load everything on signals that usually come
    // before a search instead: the first touch on the page, and the on-screen
    // keyboard opening (the visual viewport shrinks) when the find bar is used
    // without touching the page first. A false alarm only loads the remaining
    // chunks a little earlier than the background loader would.
    let everythingRequested = false;
    function loadEverythingOnce() {
        if (everythingRequested) return;
        everythingRequested = true;
        loadEverything();
    }

    window.addEventListener("touchstart", loadEverythingOnce, { once: true, passive: true });

    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", () => {
            const viewport = window.visualViewport;
            // Ignore pinch zoom (scale > 1) and the small changes caused by
            // the browser's address bar hiding while scrolling.
            if (viewport.scale <= 1 && viewport.height < window.innerHeight * 0.8) {
                loadEverythingOnce();
            }
        });
    }

    watchSentinel();
    goToHash();

    if (document.readyState === "complete") {
        setTimeout(scheduleBackgroundLoad, BACKGROUND_DELAY);
    } else {
        window.addEventListener("load", () => setTimeout(scheduleBackgroundLoad, BACKGROUND_DELAY));
    }
    window.addEventListener("hashchange", goToHash);
})();
