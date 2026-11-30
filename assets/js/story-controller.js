/*
 * Project: Australian Road Trauma Hospitalisations Dashboard (2011-2021)
 * Team: Cats-viz (Thi To Quyen Le, Quang Dinh Le)
 *
 * GenAI Acknowledgement & Prompt Summary:
 * Generative AI (Google Gemini) was used as a coding and debugging assistant under human review.
 * Summary of prompts used:
 * 1. "Refactor hardcoded SVG width, height, and margin variables into a shared constants file (shared-constants.js) across all four D3 charts."
 * 2. "Fix UTF-8 character encoding issues (mojibake) using JavaScript Unicode escape sequences and prevent overlapping labels on small D3 treemap tiles."
 * 3. "Create story-controller.js and story-page.js to support deep-dive road-user narratives, an accessible modal exploration guide, and URL parameter filtering (?focus=...)."
 * All data mappings, D3 scales, DOM selectors, and visual outputs were manually verified against BITRE/AIHW datasets.
 */
(() => {
    const TOP_THREE = ["Car driver", "Motorcyclist", "Pedal cyclist"];

    function syncLineChart(targetUser) {
        const checkboxes = document.querySelectorAll("#road-user-checkboxes input[type='checkbox']");
        if (!checkboxes.length) return false;

        const targetSet = targetUser === "Overview" ? new Set(TOP_THREE) : new Set([targetUser]);
        checkboxes.forEach(cb => {
            const shouldCheck = targetSet.has(cb.value);
            if (cb.checked !== shouldCheck) {
                cb.checked = shouldCheck;
                cb.dispatchEvent(new Event("change", { bubbles: true }));
            }
        });
        return true;
    }

    function syncDivergingChart(targetUser) {
        const groups = document.querySelectorAll("#diverging-chart .bar-group");
        if (!groups.length) return false;

        groups.forEach(group => {
            const label = group.querySelector(".category-label")?.textContent?.trim();
            if (targetUser === "Overview") {
                group.style.opacity = "1";
                group.classList.remove("story-highlight-bar");
            } else if (label === targetUser) {
                group.style.opacity = "1";
                group.classList.add("story-highlight-bar");
            } else {
                group.style.opacity = "0.28";
                group.classList.remove("story-highlight-bar");
            }
        });
        return true;
    }

    function syncSelectControl(selectId, value) {
        const sel = document.getElementById(selectId);
        if (!sel || sel.options.length === 0) return false;
        const exists = Array.from(sel.options).some(opt => opt.value === value);
        if (!exists) return false;

        if (sel.value !== value) {
            sel.value = value;
            sel.dispatchEvent(new Event("change", { bubbles: true }));
        }
        return true;
    }

    function applyDashboardFocus(targetUser) {
        let attempts = 0;
        const maxAttempts = 30; // retry up to ~4.5s while D3 loads CSVs

        const timer = setInterval(() => {
            attempts++;
            const q1Done = syncLineChart(targetUser);
            const q2Done = syncDivergingChart(targetUser);
            const q3Done = syncSelectControl("cp-road-user-select", targetUser === "Overview" ? "Pedal cyclist" : targetUser);
            const q4Done = syncSelectControl("ag-road-user-select", targetUser === "Overview" ? "All" : targetUser);

            if ((q1Done && q2Done && q3Done && q4Done) || attempts >= maxAttempts) {
                clearInterval(timer);
            }
        }, 150);
    }

    document.addEventListener("DOMContentLoaded", () => {
        // 1. Modal Exploration Guide
        const overlay = document.getElementById("guide-modal-overlay");
        const openBtn = document.getElementById("open-guide-modal");
        const closeBtn = document.getElementById("close-guide-modal");
        const doneBtn = document.getElementById("done-guide-modal");

        if (overlay && openBtn) {
            const openModal = () => { overlay.hidden = false; };
            const closeModal = () => { overlay.hidden = true; };

            openBtn.addEventListener("click", openModal);
            if (closeBtn) closeBtn.addEventListener("click", closeModal);
            if (doneBtn) doneBtn.addEventListener("click", closeModal);
            overlay.addEventListener("click", e => { if (e.target === overlay) closeModal(); });
            document.addEventListener("keydown", e => { if (e.key === "Escape" && !overlay.hidden) closeModal(); });
        }

        // 2. Auto-filter dashboard when arriving from story.html?user=... via ?focus=...
        const params = new URLSearchParams(window.location.search);
        const focusUser = params.get("focus");
        const banner = document.getElementById("active-focus-banner");
        const bannerText = document.getElementById("active-focus-text");
        const clearBtn = document.getElementById("clear-focus-btn");

        if (focusUser && TOP_THREE.includes(focusUser)) {
            if (banner && bannerText) {
                bannerText.textContent = `All 4 charts are filtered to "${focusUser}" (2011–2021). Hover bars or tiles to inspect exact figures.`;
                banner.hidden = false;
            }
            applyDashboardFocus(focusUser);

            // Smooth scroll to dashboard grid
            const dashEl = document.getElementById("dashboard");
            if (dashEl) setTimeout(() => dashEl.scrollIntoView({ behavior: "smooth", block: "start" }), 250);
        }

        if (clearBtn && banner) {
            clearBtn.addEventListener("click", () => {
                banner.hidden = true;
                applyDashboardFocus("Overview");
                window.history.replaceState({}, "", "index.html");
            });
        }
    });
})();