const PATCH_TYPES_STORAGE_KEY = 'patch-type-dropdown-selections';
const DEFAULT_CHECKED = ['alpha', 'beta', 'ptr', 'hotfix', 'live', 'revert'];

const dropdown = document.getElementById('patch-dropdown');
const button = dropdown.querySelector('.dropdown-button');
const panel = dropdown.querySelector('.dropdown-content');
const checkboxes = panel.querySelectorAll('input[type="checkbox"]');
const warningDiv = document.querySelector('.warning.checkbox');
const patchesList = document.querySelector('.panels-list[data-chunks]');

// Load saved selections, falling back to all-checked default
function loadSelections() {
    try {
        const saved = localStorage.getItem(PATCH_TYPES_STORAGE_KEY);
        return saved ? JSON.parse(saved) : DEFAULT_CHECKED;
    } catch {
        return DEFAULT_CHECKED;
    }
}

// Save current selections to localStorage
function saveSelections() {
    const checked = [...checkboxes]
        .filter(cb => cb.checked)
        .map(cb => cb.value);
    try {
        localStorage.setItem(PATCH_TYPES_STORAGE_KEY, JSON.stringify(checked));
    } catch {
        // Fail silently when storage unavailable (e.g. private browsing quota exceeded)
    }
}

// True while older patches have not been loaded yet (see load-more-patches.js)
function hasUnloadedPatches() {
    return Boolean(patchesList) && Number(patchesList.dataset.loaded || 0) < Number(patchesList.dataset.chunks);
}

function updateWarning() {
    if (!warningDiv) return;

    // No Patch Type selected: nothing can ever match, so warn right away,
    // even while older patches are still loading in the background.
    if (![...checkboxes].some(cb => cb.checked)) {
        warningDiv.classList.remove('hidden');
        return;
    }

    // Some types are selected, but older patches that have not been loaded
    // yet may still match: do not warn until everything is in the page.
    if (hasUnloadedPatches()) {
        warningDiv.classList.add('hidden');
        return;
    }

    const panels = document.querySelectorAll('.panel-patch');
    const allPanelsHidden = [...panels].every(p => window.getComputedStyle(p).display === 'none');
    warningDiv.classList.toggle('hidden', !allPanelsHidden);
}

function setVisibilityForValue(value, show) {
    document.querySelectorAll('.toggle-' + value).forEach(el => {
        el.classList.toggle('hidden', !show);
    });
}

// Apply saved state to checkboxes and trigger visibility updates
function applySelections(checkedValues) {
    checkboxes.forEach(cb => {
        cb.checked = checkedValues.includes(cb.value);
        setVisibilityForValue(cb.value, cb.checked);
    });
    updateWarning();
}

// Dropdown toggle
button.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('open');
});

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('open');
    }
});

// Checkbox listeners
checkboxes.forEach(cb => {
    cb.addEventListener('change', () => {
        setVisibilityForValue(cb.value, cb.checked);
        saveSelections();
        updateWarning();
    });
});

// Apply the current selections to patches loaded after the page
document.addEventListener('patches-loaded', () => {
    checkboxes.forEach(cb => setVisibilityForValue(cb.value, cb.checked));
    updateWarning();
});

// Initialise on page load
document.addEventListener('DOMContentLoaded', () => {
    applySelections(loadSelections());
});
