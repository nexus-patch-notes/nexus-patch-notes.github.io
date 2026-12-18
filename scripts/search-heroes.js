function SearchHeroes() {
    const aliases = {
        bw: "Brightwing",
        dc: "Deckard",
        dw: "Deathwing",
        gd: "Gul'dan",
        gm: "Greymane",
        jr: "Junkrat",
        kt: "Kael'thas",
        ktz: "Kel'Thuzad",
        lm: "Li-Ming",
        mg: "Mal'Ganis",
        tlv: "The Lost Vikings",
        wm: "Whitemane",
        zj: "Zul'jin"
    };

    const normalize = text => text
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")  // strips accents (ú -> u)
        .replace(/[-'.]/g, "")  // strips - ' .
        .toUpperCase();

    const typed = normalize(document.getElementById("HeroesInput").value.trim());
    const alias = aliases[typed.toLowerCase()];
    const filter = alias ? normalize(alias) : typed;

    const tr = document.getElementById("HeroesTable").getElementsByTagName("tr");
    const columns = [1, 2];

    for (let i = 1; i < tr.length; i++) {
        const td = tr[i].getElementsByTagName("td");
        const match = columns.some(c => td[c] && normalize(td[c].textContent).includes(filter));
        tr[i].style.display = match ? "" : "none";
    }
}
