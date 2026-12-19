// Cogwheel menu: expand/collapse Patch Types, Categories and Subcategories.
// Needs toggle-section.js (loadStates, setSection, ...) to be loaded first.

const COLLAPSED_PATCH_TYPES_STORAGE_KEY = 'collapsed-patch-types';

function loadCollapsedPatchTypes() {
    try {
        const saved = JSON.parse(localStorage.getItem(COLLAPSED_PATCH_TYPES_STORAGE_KEY));
        return Array.isArray(saved) ? saved : [];
    } catch {
        return [];
    }
}

function saveCollapsedPatchTypes(patchTypes) {
    try {
        localStorage.setItem(COLLAPSED_PATCH_TYPES_STORAGE_KEY, JSON.stringify(patchTypes));
    } catch {
        // Fail silently when storage is unavailable
    }
}

// Collapses the body of every Patch panel of the saved Patch Types inside `root`
// (the whole document, or panels that were loaded later). Uses its own class
// instead of "hidden", because toggleDetails() flips "hidden" on every ".toggle".
function applyPatchTypeStates(root = document) {
    const collapsed = loadCollapsedPatchTypes();
    ['alpha', 'beta', 'ptr', 'hotfix', 'live', 'revert'].forEach(type => {
        const selector = '.panel-patch.toggle-' + type;
        const panels = [...root.querySelectorAll(selector)];
        if (root.matches && root.matches(selector)) panels.push(root);
        panels.forEach(panel => {
            panel.classList.toggle('type-collapsed', collapsed.includes(type));
        });
    });
}

(() => {
    const menu = document.getElementById('settings-menu');
    if (!menu) return;

    const button = menu.querySelector('.settings-button');
    const items = [...menu.querySelectorAll('.settings-item')];

    // Checked = expanded, unchecked = collapsed.
    function refreshItems() {
        const sectionStates = loadStates();
        const collapsedTypes = loadCollapsedPatchTypes();
        items.forEach(item => {
            const { group, id } = item.dataset;
            const isCollapsed = group === 'types'
                ? collapsedTypes.includes(id)
                : sectionStates[id] === 'collapsed';
            item.setAttribute('aria-checked', String(!isCollapsed));
        });
    }

    function setOpen(isOpen) {
        if (isOpen) refreshItems(); // Sections can also be toggled by clicking their headers
        menu.classList.toggle('open', isOpen);
        button.setAttribute('aria-expanded', String(isOpen));
    }

    button.addEventListener('click', () => setOpen(!menu.classList.contains('open')));

    menu.addEventListener('click', event => {
        const item = event.target.closest('.settings-item');
        if (!item) return;

        const { group, id } = item.dataset;
        const collapse = item.getAttribute('aria-checked') === 'true';

        if (group === 'types') {
            const collapsed = loadCollapsedPatchTypes().filter(type => type !== id);
            if (collapse) collapsed.push(id);
            saveCollapsedPatchTypes(collapsed);
            applyPatchTypeStates();
        } else {
            setSection(id, collapse);
        }
        refreshItems();
    });

    document.addEventListener('click', event => {
        if (!menu.contains(event.target)) setOpen(false);
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.classList.contains('open')) {
            setOpen(false);
            button.focus();
        }
    });

    // Panels loaded later (see load-chunks.js) get the saved state as well.
    document.addEventListener('patches-loaded', event => {
        event.detail.panels.forEach(panel => applyPatchTypeStates(panel));
    });

    applyPatchTypeStates();
    refreshItems();
})();
