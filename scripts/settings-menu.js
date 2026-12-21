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

// Id of every patch -> the chunk that contains it (only on the pages with chunks)
let patchChunkMap = null;

// True while the page was opened with a link to a patch that is in a chunk that has
// not been loaded yet (see load-chunks.js).
function isLinkedPatchPending() {
    if (!location.hash) return false;

    if (patchChunkMap === null) {
        const mapElement = document.getElementById('patch-chunk-map');
        try {
            patchChunkMap = mapElement ? JSON.parse(mapElement.textContent) : {};
        } catch {
            patchChunkMap = {};
        }
    }

    try {
        const id = decodeURIComponent(location.hash.slice(1));
        return !document.getElementById(id) && id in patchChunkMap;
    } catch {
        return false; // Malformed link
    }
}

// "Loading…" notice, shown instead of an empty page while more patches are
// on their way. Created the first time it is needed.
function setLoadingNotice(visible, warning) {
    let notice = document.querySelector('.loading-patches');
    if (!notice) {
        if (!visible) return;
        notice = document.createElement('div');
        notice.className = 'warning checkbox loading-patches';
        notice.textContent = 'Loading…';
        warning.before(notice);
    }
    notice.classList.toggle('visible', visible);
}

// Shows the "No results found" warning when no Patch is left to look at, and a
// "Loading…" notice while nothing is visible yet but more patches can still
// be loaded (see load-chunks.js).
function updateEmptyWarning() {
    const warnings = document.querySelectorAll('.warning.checkbox:not(.loading-patches)');
    if (warnings.length === 0) return;

    const states = loadPatchTypeStates();
    const allTypesHidden = PATCH_TYPES.every(type => getPatchTypeState(states, type) === 'hidden');

    // Also covers pages where only some types exist. The pinned (latest) patch is always
    // shown, so it says nothing about the filters.
    const panels = [...document.querySelectorAll(
        PATCH_TYPES.map(type => '.panel-patch.toggle-' + type).join(',')
    )].filter(panel => !panel.classList.contains('patch-pinned'));
    const isShown = panel => !panel.classList.contains('type-hidden') || panel.classList.contains('type-revealed');
    const hasVisiblePanel = panels.some(isShown);
    const hasRevealedPanel = panels.some(panel => panel.classList.contains('type-revealed'));
    const hasMoreToLoad = document.getElementById('load-more-sentinel') !== null;
    const linkPending = isLinkedPatchPending();

    // Nothing to show yet, but the result is not final: patches that match may still
    // arrive, or the patch of the link is about to be shown.
    const isWaiting = !hasVisiblePanel && hasMoreToLoad && (!allTypesHidden || linkPending);
    const isEmpty = panels.length > 0 && !hasVisiblePanel && !hasMoreToLoad;
    const showWarning = !isWaiting && ((allTypesHidden && !hasRevealedPanel && !linkPending) || isEmpty);

    warnings.forEach(warning => warning.classList.toggle('visible', showWarning));
    setLoadingNotice(isWaiting, warnings[0]);
}

// Keeps the title button and the icon of a patch in line with the panel's state.
function syncPatchToggle(panel) {
    const toggle = panel.querySelector('.panel-heading .patch-toggle');
    if (!toggle) return;

    const collapsed = panel.classList.contains('type-collapsed');
    const label = collapsed ? 'Expand patch' : 'Collapse patch';
    toggle.setAttribute('aria-expanded', String(!collapsed));
    toggle.title = label;

    const icon = panel.querySelector('.panel-heading .patch-icon');
    if (icon) icon.title = label;
}

function setPatchCollapsed(panel, collapsed) {
    panel.classList.toggle('type-collapsed', collapsed);
    syncPatchToggle(panel);
}

// Collapses or expands a single patch (clicking its icon or its title). This is a temporary,
// local change: it is not saved, and the settings menu overrides it.
function togglePatch(button) {
    const panel = button.closest('.panel-patch');
    if (!panel) return;

    // Nothing to collapse, or the details are hidden with the layers icon
    const body = panel.querySelector(':scope > .panel-body');
    if (!body || body.classList.contains('hidden')) return;

    setPatchCollapsed(panel, !panel.classList.contains('type-collapsed'));
}

// A patch of a hidden Patch Type is shown anyway when the page is opened with a link
// to it, or when it is the latest patch. It is marked with the red circle of the
// settings menu, except for the latest patch, which only has its pin. The menu wins
// afterwards, except for the latest patch: changing that Patch Type in the menu puts
// the patch back in the saved state.
function revealPatch(panel) {
    panel.classList.add('type-revealed');

    if (!panel.classList.contains('patch-pinned') && !panel.querySelector(':scope > .hidden-badge')) {
        const badge = document.createElement('span');
        badge.className = 'settings-check hidden-badge';
        badge.setAttribute('role', 'img');
        badge.setAttribute('aria-label', 'Hidden by your filters');
        badge.title = 'Hidden by your filters';
        panel.appendChild(badge); // Placed on the top-right corner of the panel by the CSS
    }
    updateEmptyWarning();
}

function unrevealPatch(panel) {
    if (!panel.classList.contains('type-revealed')) return;

    panel.classList.remove('type-revealed');
    panel.querySelector(':scope > .hidden-badge')?.remove();
}


const PIN_ICON_SRC = 'images/icons/pin.svg'; // The Patches page is in the root folder

// The latest patch is the first one of the list. On the Patches page it is always shown
// at the top, even if its Patch Type is hidden, so that nobody misses it. A pin on the
// top-right corner of the panel says so. (On the other pages the first panel is only the
// latest patch of that hero or battleground, so nothing is pinned there.)
function pinLatestPatch() {
    if (!document.querySelector('.panels-list[data-chunks]')) return;

    const latest = document.querySelector('.panel-patch[class*="toggle-"]');
    if (!latest) return;

    latest.classList.add('patch-pinned');

    if (!latest.querySelector(':scope > .pinned-badge')) {
        const pin = document.createElement('span');
        pin.className = 'pinned-badge';
        pin.setAttribute('role', 'img');
        pin.setAttribute('aria-label', 'Latest patch');
        pin.title = 'Latest patch, always shown';

        const icon = document.createElement('img');
        icon.src = PIN_ICON_SRC;
        icon.alt = '';
        icon.setAttribute('aria-hidden', 'true');
        icon.setAttribute('width', '16');
        icon.setAttribute('height', '16');
        pin.appendChild(icon);
        latest.appendChild(pin); // Placed on the top-right corner of the panel by the CSS
    }

    // Shown even if its Patch Type is hidden, with the pin as its only marker
    latest.querySelector(':scope > .hidden-badge')?.remove();
    if (latest.classList.contains('type-hidden')) revealPatch(latest);
}

// A link to a patch (or to something inside it) must not land on a collapsed or
// hidden panel. Only done once, for the link the page was opened with.
let linkedPatchHandled = false;

function expandLinkedPatch() {
    if (linkedPatchHandled || !location.hash) return;

    let target = null;
    try {
        target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch {
        return; // Malformed link
    }
    if (!target) return; // It may be in a panel that is not loaded yet

    linkedPatchHandled = true;
    const panel = target.closest('.panel-patch');
    if (!panel) return;

    if (panel.classList.contains('type-hidden')) revealPatch(panel);
    setPatchCollapsed(panel, false);
}

// Applies the saved Patch Type states to the panels inside `root` (the whole
// document, or panels that were loaded later). `types` limits it to some Patch
// Types, so that changing one in the menu leaves the patches of the others as the
// user left them. Collapsing and hiding use their own classes instead of "hidden",
// because toggleDetails() flips "hidden" on every ".toggle".
function applyPatchTypeStates(root = document, types = PATCH_TYPES) {
    const states = loadPatchTypeStates();
    types.forEach(type => {
        const selector = '.panel-patch.toggle-' + type;
        const state = getPatchTypeState(states, type);
        const panels = [...root.querySelectorAll(selector)];
        if (root.matches && root.matches(selector)) panels.push(root);
        panels.forEach(panel => setPanelTypeState(panel, state));
    });
    pinLatestPatch();
    updateEmptyWarning();
}

// Puts one panel in the state of its Patch Type.
function setPanelTypeState(panel, state) {
    unrevealPatch(panel);
    panel.classList.toggle('type-collapsed', state === 'collapsed');
    panel.classList.toggle('type-hidden', state === 'hidden');
    syncPatchToggle(panel);
}

// Panels that were loaded later (see load-chunks.js): the saved states are read once
// and the page is checked once for the whole chunk, not once for every panel.
function applyPatchTypeStatesToPanels(panels) {
    const states = loadPatchTypeStates();
    panels.forEach(panel => {
        const type = PATCH_TYPES.find(patchType => panel.classList.contains('toggle-' + patchType));
        if (type) setPanelTypeState(panel, getPatchTypeState(states, type));
    });
    pinLatestPatch();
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
            applyPatchTypeStates(document, groupItems.map(item => item.dataset.id));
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
        applyPatchTypeStatesToPanels(event.detail.panels);
        expandLinkedPatch();
    });

    applyPatchTypeStates();
    expandLinkedPatch();
    refreshItems();
})();
