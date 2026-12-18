// Remembers whether details are currently hidden, so that panels loaded
// later (see load-chunks.js) can be put in the same state.
let detailsToggled = false;

// On the Heroes and Battlegrounds pages the state is also saved in localStorage
// (one preference shared by both pages), so they always use the same layout
// and open the way the user left them.
const DETAILS_STORAGE_KEY = "details";

function getDetailsStorageKey() {
    if (
        document.getElementById("heroes-list") ||
        document.getElementById("battlegrounds-list")
    ) {
        return DETAILS_STORAGE_KEY;
    }
    return null; // other pages (e.g. Patches) are not remembered
}

function saveDetailsState() {
    const key = getDetailsStorageKey();
    if (!key) return;
    try {
        localStorage.setItem(key, detailsToggled ? "hidden" : "visible");
    } catch {
        // Fail silently when storage unavailable (e.g. private browsing)
    }
}

function restoreDetailsState() {
    const key = getDetailsStorageKey();
    if (!key) return;
    try {
        if (localStorage.getItem(key) === "hidden" && !detailsToggled) {
            if (document.documentElement.dataset.detailsApplied) {
                // The inline script already applied it before first paint
                detailsToggled = true;
            } else {
                toggleDetails();
            }
        }
    } catch {
        // Storage unavailable: keep the default state
    }
}

function toggleDetails() {
    detailsToggled = !detailsToggled;
    document.querySelectorAll(".toggle").forEach(el => {
        el.classList.toggle("hidden");
    });
    saveDetailsState();
}

document.addEventListener("DOMContentLoaded", restoreDetailsState);

document.addEventListener("patches-loaded", (event) => {
    if (!detailsToggled) return;
    event.detail.panels.forEach(panel => {
        panel.querySelectorAll(".toggle").forEach(el => el.classList.add("hidden"));
    });
});
