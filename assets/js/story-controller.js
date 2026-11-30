(() => {
    document.addEventListener("DOMContentLoaded", () => {
        const overlay = document.getElementById("guide-modal-overlay");
        const openBtn = document.getElementById("open-guide-modal");
        const closeBtn = document.getElementById("close-guide-modal");
        const doneBtn = document.getElementById("done-guide-modal");

        if (!overlay || !openBtn) return;

        const openModal = () => { overlay.hidden = false; };
        const closeModal = () => { overlay.hidden = true; };

        openBtn.addEventListener("click", openModal);
        if (closeBtn) closeBtn.addEventListener("click", closeModal);
        if (doneBtn) doneBtn.addEventListener("click", closeModal);
        overlay.addEventListener("click", e => {
            if (e.target === overlay) closeModal();
        });
        document.addEventListener("keydown", e => {
            if (e.key === "Escape" && !overlay.hidden) closeModal();
        });
    });
})();