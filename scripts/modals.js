function setupModal(modalId, buttonSelector) {
    const modal = document.getElementById(modalId);
    const buttons = document.querySelectorAll(buttonSelector);
    const close = modal.querySelector(".close");

    buttons.forEach(button => {
        button.onclick = () => modal.style.display = "flex";
    });

    close.onclick = () => modal.style.display = "none";

    window.addEventListener("click", (event) => {
        if (event.target == modal) modal.style.display = "none";
    });
}

setupModal("developers-modal", ".developers-button");
setupModal("supporters-modal", ".supporters-button");
