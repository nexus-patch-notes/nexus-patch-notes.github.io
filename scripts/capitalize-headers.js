document.querySelectorAll('.table-condensed th').forEach(th => {
    th.textContent = th.textContent
    .toLowerCase()
    .replace(/\\b\\w/g, c => c.toUpperCase());
});
