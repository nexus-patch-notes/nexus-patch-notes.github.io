let sortDirection = {};

function sortTable(column, header) {
    const table = header.closest('table');
    const rows = Array.from(table.tBodies[0].rows).slice(1); // Skip first row
    const isDescending = !sortDirection[column];
    sortDirection[column] = isDescending;

    rows.sort((a, b) => {
        let aText, bText;

        if (table.id === 'HeroesTable' && column === 2) {
            aText = a.cells[column].querySelector('svg title')?.textContent.trim() || '';
            bText = b.cells[column].querySelector('svg title')?.textContent.trim() || '';
        } else {
            aText = a.cells[column].innerText.trim();
            bText = b.cells[column].innerText.trim();
        }

        return aText.localeCompare(bText, undefined, { numeric: true }) * (isDescending ? -1 : 1);
    });

    rows.forEach(row => table.tBodies[0].removeChild(row));
    rows.forEach(row => table.tBodies[0].appendChild(row));

    document.querySelectorAll(".sort-icon").forEach(icon => icon.textContent = "");
    header.querySelector(".sort-icon").textContent = isDescending ? " ▼" : " ▲";
}
