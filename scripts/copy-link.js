let toastTimeout;

function CopyLink(element) {
    // Current page without its query string and fragment, plus the panel's own
    // "#patch..." fragment. new URL() resolves the relative href for us.
    const base = new URL(window.location.href);
    base.search = "";
    base.hash = "";
    const text = new URL(element.getAttribute("href"), base).href;

    navigator.clipboard.writeText(text).then(() => {
        const toast = document.getElementById("toast");
        if (!toast) return;
        toast.classList.add("show");
        clearTimeout(toastTimeout); // Repeated clicks restart the timer.
        toastTimeout = setTimeout(() => toast.classList.remove("show"), 3000);
    }).catch(() => {
        // Clipboard unavailable (e.g. insecure context): do not claim success.
    });
}
