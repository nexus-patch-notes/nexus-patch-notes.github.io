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

// Tooltip of a Category or Subcategory label: what a click does at the moment.
function updateLabelTitle(label) {
    label.title = label.classList.contains('collapsed') ? 'Expand' : 'Collapse';
}

// Returns the section elements that belong to the clicked header label: the
// following siblings of its title that have the class "<category>-section",
// up to the next title. Sections with the same name elsewhere are not included.
function getSectionsOfLabel(label, category) {
    const title = label.closest('.category-title, .subcategory-title');
    if (!title) return [];

    // A Category owns everything until the next Category, a Subcategory only
    // until the next title of any kind.
    const stopSelector = label.classList.contains('category-label')
        ? '.category-title'
        : '.category-title, .subcategory-title';
    const sectionSelector = '.' + CSS.escape(category) + '-section';

    const sections = [];
    for (let el = title.nextElementSibling; el; el = el.nextElementSibling) {
        if (el.matches(stopSelector)) break;
        if (el.matches(sectionSelector)) sections.push(el);
    }
    return sections;
}

// Collapses or expands only the section of the clicked header. This is a
// temporary, local change: it is not saved and it does not touch the settings menu.
function toggleSection(category, label = window.event?.currentTarget) {
    if (!label) return;

    const sections = getSectionsOfLabel(label, category);
    if (sections.length === 0) return;

    const collapse = sections.some(el => !el.classList.contains('hidden'));
    sections.forEach(el => el.classList.toggle('hidden', collapse));
    label.classList.toggle('collapsed', collapse);
    updateLabelTitle(label);
}

// Sets every section with this name to an explicit state and saves it. Used by
// the settings menu, so it also overrides any local change made by clicking headers.
function setSection(category, collapsed) {
    const id = CSS.escape(category);
    document.querySelectorAll('.' + id + '-section').forEach(el => {
        el.classList.toggle('hidden', collapsed);
    });

    document.querySelectorAll('.' + id + '-label').forEach(el => {
        el.classList.toggle('collapsed', collapsed);
        updateLabelTitle(el);
    });

    const states = loadStates();
    states[category] = collapsed ? 'collapsed' : 'expanded';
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

    // Every label gets its tooltip, also the expanded ones
    root.querySelectorAll('.category-label, .subcategory-label').forEach(updateLabelTitle);
}

document.addEventListener('DOMContentLoaded', () => restoreSectionStates());

// Panels loaded later (see load-chunks.js) get the saved state as well.
document.addEventListener('patches-loaded', (event) => {
    event.detail.panels.forEach(panel => restoreSectionStates(panel));
});
