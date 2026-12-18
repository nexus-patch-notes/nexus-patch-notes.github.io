document.querySelectorAll('tr[data-href]').forEach(tr => {
    tr.style.cursor = 'pointer';
    tr.tabIndex = 0; // Make focusable for keyboard users

    // Left click or Ctrl/Command + click
    tr.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey) {
            window.open(tr.dataset.href, '_blank');
        } else {
            window.location.href = tr.dataset.href;
        }
    });

    // Middle click support
    tr.addEventListener('mousedown', (e) => {
        if (e.button === 1) {
            e.preventDefault(); // prevent autoscroll
            window.open(tr.dataset.href, '_blank');
        }
    });

    // Keyboard accessibility (Enter or Space)
    tr.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            tr.click();
        }
    });
});
