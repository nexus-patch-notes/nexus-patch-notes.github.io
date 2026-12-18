function SearchBattlegrounds() {
    var input, filter, table, tr, td, i, txtValue;
    input = document.getElementById("BattlegroundsInput");
    filter = input.value.toUpperCase().replace("ú","u").replaceAll("-","").replaceAll("'","").replaceAll(".","");
    table = document.getElementById("BattlegroundsTable");
    tr = table.getElementsByTagName("tr");

    for (i = 1; i < tr.length; i++) {
        td = tr[i].getElementsByTagName("td")[1];
        content = td.textContent.replace("ú","u").replaceAll("-","").replaceAll("'","").replaceAll(".","");
        if (td) {
            txtValue = content || td.innerText;
            if (txtValue.toUpperCase().indexOf(filter) > -1) {
                tr[i].style.display = "";
            } else {
                tr[i].style.display = "none";
            }
        }
    }
}
