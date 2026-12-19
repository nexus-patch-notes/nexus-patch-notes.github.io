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
    const allItems = [...menu.querySelectorAll('.settings-item')];
    const allButtons = allItems.filter(item => item.classList.contains('settings-all'));
    const items = allItems.filter(item => !item.classList.contains('settings-all'));

    // Checked = expanded, unchecked = collapsed. The "All" row of each group is
    // checked when every entry is expanded, unchecked when every entry is
    // collapsed and "mixed" otherwise.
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

        allButtons.forEach(allButton => {
            const groupItems = items.filter(item => item.dataset.group === allButton.dataset.group);
            const expanded = groupItems.filter(item => item.getAttribute('aria-checked') === 'true').length;
            const state = expanded === groupItems.length ? 'true' : expanded === 0 ? 'false' : 'mixed';
            allButton.setAttribute('aria-checked', state);
        });
    }

    // Collapses or expands the given entries of one group at once.
    function setGroupItems(group, groupItems, collapse) {
        if (group === 'types') {
            const ids = groupItems.map(item => item.dataset.id);
            const collapsed = loadCollapsedPatchTypes().filter(type => !ids.includes(type));
            if (collapse) collapsed.push(...ids);
            saveCollapsedPatchTypes(collapsed);
            applyPatchTypeStates();
        } else {
            groupItems.forEach(item => setSection(item.dataset.id, collapse));
        }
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

        const { group } = item.dataset;

        // Only everything expanded collapses the group; "mixed" or collapsed expands it.
        const collapse = item.getAttribute('aria-checked') === 'true';

        const targets = item.classList.contains('settings-all')
            ? items.filter(other => other.dataset.group === group)
            : [item];
        setGroupItems(group, targets, collapse);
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
