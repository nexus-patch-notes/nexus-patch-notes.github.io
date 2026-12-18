const CATEGORIES = [
    "general",
    "battlegrounds",
    "heroes",
    "collection",
    "user-interface",
    "new-releases",
    "balance-updates",
    "bug-fixes"
];
const COLLAPSIBLE_SECTIONS_STORAGE_KEY = 'collapsible-sections';
const DEFAULT_STATES = Object.fromEntries(CATEGORIES.map(c => [c, 'expanded']));

function loadStates() {
    try {
        const saved = localStorage.getItem(COLLAPSIBLE_SECTIONS_STORAGE_KEY);
        return saved ? { ...DEFAULT_STATES, ...JSON.parse(saved) } : DEFAULT_STATES;
    } catch {
        return DEFAULT_STATES;
    }
}

function saveStates(states) {
    try {
        localStorage.setItem(COLLAPSIBLE_SECTIONS_STORAGE_KEY, JSON.stringify(states));
    } catch {
        // Fail silently when storage unavailable (e.g. private browsing quota exceeded)
    }
}

function toggleSection(category) {
    document.querySelectorAll('.' + category + '-section').forEach(el => {
        el.classList.toggle('hidden');
    });

    document.querySelectorAll('.' + category + '-label').forEach(el => {
        el.classList.toggle('collapsed');
    });

    const isCollapsed = document.querySelector('.' + category + '-section').classList.contains('hidden');
    const states = loadStates();
    states[category] = isCollapsed ? 'collapsed' : 'expanded';
    saveStates(states);
}

// Applies the saved collapsed sections inside `root` (the whole document, or
// panels that were loaded later). Only adds classes, so it is safe to repeat.
function restoreSectionStates(root = document) {
    const states = loadStates();
    Object.entries(states).forEach(([category, state]) => {
        if (state !== 'collapsed') return;
        const id = CSS.escape(category);
        root.querySelectorAll('.' + id + '-section').forEach(el => {
            el.classList.add('hidden');
        });
        root.querySelectorAll('.' + id + '-label').forEach(el => {
            el.classList.add('collapsed');
        });
    });
}

document.addEventListener('DOMContentLoaded', () => restoreSectionStates());

// Panels loaded later (see load-chunks.js) get the saved state as well.
document.addEventListener('patches-loaded', (event) => {
    event.detail.panels.forEach(panel => restoreSectionStates(panel));
});
