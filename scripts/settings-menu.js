// Cogwheel menu: expand/collapse (and hide) Patch Types, Categories and Subcategories.
// Needs toggle-section.js (loadStates, setSection, ...) to be loaded first.

const PATCH_TYPES = ['alpha', 'beta', 'ptr', 'hotfix', 'live', 'revert'];
const PATCH_TYPE_STATES_STORAGE_KEY = 'patch-type-states';
const LEGACY_COLLAPSED_PATCH_TYPES_STORAGE_KEY = 'collapsed-patch-types';

// States of each group, in the order a click cycles through them.
// Only Patch Types can be hidden; Categories and Subcategories are expanded or collapsed.
const STATE_CYCLES = {
    types: ['expanded', 'collapsed', 'hidden'],
    categories: ['expanded', 'collapsed'],
    subcategories: ['expanded', 'collapsed'],
};

const STATE_LABELS = {
    expanded: 'Expanded',
    collapsed: 'Collapsed',
    hidden: 'Hidden',
    mixed: 'Mixed',
};

// Returns { alpha: 'collapsed', beta: 'hidden', ... }. Missing types are expanded.
function loadPatchTypeStates() {
    try {
        const saved = JSON.parse(localStorage.getItem(PATCH_TYPE_STATES_STORAGE_KEY));
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) return saved;

        // Previous version: a list of collapsed Patch Types
        const legacy = JSON.parse(localStorage.getItem(LEGACY_COLLAPSED_PATCH_TYPES_STORAGE_KEY));
        if (Array.isArray(legacy)) {
            return Object.fromEntries(legacy.map(type => [type, 'collapsed']));
        }
    } catch {
        // Fall through to the defaults
    }
    return {};
}

function savePatchTypeStates(states) {
    try {
        localStorage.setItem(PATCH_TYPE_STATES_STORAGE_KEY, JSON.stringify(states));
    } catch {
        // Fail silently when storage is unavailable
    }
}

function getPatchTypeState(states, type) {
    return STATE_CYCLES.types.includes(states[type]) ? states[type] : 'expanded';
}

// Shows the "No results found" warning when no Patch is left to look at.
function updateEmptyWarning() {
    const warnings = document.querySelectorAll('.warning.checkbox');
    if (warnings.length === 0) return;

    const states = loadPatchTypeStates();
    const allTypesHidden = PATCH_TYPES.every(type => getPatchTypeState(states, type) === 'hidden');

    // Also covers pages where only some types exist. While more Patches can still
    // be loaded (see load-chunks.js), an empty page is not final.
    const panels = [...document.querySelectorAll(
        PATCH_TYPES.map(type => '.panel-patch.toggle-' + type).join(',')
    )];
    const hasVisiblePanel = panels.some(panel => !panel.classList.contains('type-hidden'));
    const hasMoreToLoad = document.getElementById('load-more-sentinel') !== null;
    const isEmpty = panels.length > 0 && !hasVisiblePanel && !hasMoreToLoad;

    warnings.forEach(warning => warning.classList.toggle('visible', allTypesHidden || isEmpty));
}

// Applies the saved Patch Type states to the panels inside `root` (the whole
// document, or panels that were loaded later). Collapsing and hiding use their
// own classes instead of "hidden", because toggleDetails() flips "hidden" on
// every ".toggle".
function applyPatchTypeStates(root = document) {
    const states = loadPatchTypeStates();
    PATCH_TYPES.forEach(type => {
        const selector = '.panel-patch.toggle-' + type;
        const state = getPatchTypeState(states, type);
        const panels = [...root.querySelectorAll(selector)];
        if (root.matches && root.matches(selector)) panels.push(root);
        panels.forEach(panel => {
            panel.classList.toggle('type-collapsed', state === 'collapsed');
            panel.classList.toggle('type-hidden', state === 'hidden');
        });
    });
    updateEmptyWarning();
}

(() => {
    const menu = document.getElementById('settings-menu');
    if (!menu) return;

    const button = menu.querySelector('.settings-button');
    const allItems = [...menu.querySelectorAll('.settings-item')];
    const allButtons = allItems.filter(item => item.classList.contains('settings-all'));
    const items = allItems.filter(item => !item.classList.contains('settings-all'));

    const getGroupItems = group => items.filter(item => item.dataset.group === group);

    function getState(item) {
        const { group, id } = item.dataset;
        if (group === 'types') return getPatchTypeState(loadPatchTypeStates(), id);
        return loadStates()[id] === 'collapsed' ? 'collapsed' : 'expanded';
    }

    function showState(element, state) {
        element.dataset.state = state;
        element.title = STATE_LABELS[state];
        element.setAttribute('aria-checked', state === 'expanded' ? 'true' : state === 'mixed' ? 'mixed' : 'false');
    }

    // The "All" row of a group shows the state shared by every entry, or "mixed".
    function refreshItems() {
        items.forEach(item => showState(item, getState(item)));

        allButtons.forEach(allButton => {
            const states = getGroupItems(allButton.dataset.group).map(item => item.dataset.state);
            const isShared = states.length > 0 && states.every(state => state === states[0]);
            showState(allButton, isShared ? states[0] : 'mixed');
        });
    }

    function getNextState(group, state) {
        const cycle = STATE_CYCLES[group];
        return cycle[(cycle.indexOf(state) + 1) % cycle.length];
    }

    // Puts the given entries of one group in the same state.
    function setGroupItems(group, groupItems, state) {
        if (group === 'types') {
            const states = loadPatchTypeStates();
            groupItems.forEach(item => { states[item.dataset.id] = state; });
            savePatchTypeStates(states);
            applyPatchTypeStates();
        } else {
            groupItems.forEach(item => setSection(item.dataset.id, state === 'collapsed'));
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

        if (item.classList.contains('settings-all')) {
            // Every entry in the same state moves on to the next state together;
            // mixed entries are first brought back to the first state.
            const groupItems = getGroupItems(group);
            const states = groupItems.map(getState);
            const isShared = states.every(state => state === states[0]);
            const next = isShared ? getNextState(group, states[0]) : STATE_CYCLES[group][0];
            setGroupItems(group, groupItems, next);
        } else {
            setGroupItems(group, [item], getNextState(group, getState(item)));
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
