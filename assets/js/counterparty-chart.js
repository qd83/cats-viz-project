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
    // Color scale for crash counterparty categories
    const PALETTE = [
        "#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f",
        "#edc948", "#b07aa1", "#ff9da7", "#9c755f"
    ];

    // Load crash details dataset and initialize treemap
    d3.csv("data/crash_details.csv", d => ({
        year: d.Year !== undefined && d.Year !== "" ? +d.Year : null,
        ageGroup: d.Age_Group,
        roadUser: d["Road user"],
        counterparty: d.counterparty_classify,
        injuries: +d.Injury_Count,
        bedDays: +d.Total_bed_days
    })).then(data => {
        const cleanData = data.filter(
            d => d.counterparty && !isNaN(d.injuries) && d.injuries >= 0
        );
        initCounterpartyTreemap(cleanData);
    });

    function initCounterpartyTreemap(rawData) {
        const years = Array.from(new Set(rawData.map(d => d.year).filter(y => y !== null))).sort(d3.ascending);
        const roadUsers = Array.from(new Set(rawData.map(d => d.roadUser).filter(Boolean))).sort(d3.ascending);
        const counterparties = Array.from(new Set(rawData.map(d => d.counterparty).filter(Boolean))).sort(d3.ascending);

        // Default road user is Pedal cyclist unless Details expands to All Road Users
        const defaultRoadUser = roadUsers.includes(DEFAULT_ROAD_USER) ? DEFAULT_ROAD_USER : "All";

        // Active filter state (no age group filter)
        const state = {
            year: "All",
            roadUser: defaultRoadUser,
            detailsOpen: false
        };

        const colorScale = d3.scaleOrdinal().domain(counterparties).range(PALETTE);

        // Reuse shared tooltip container across charts
        const tooltip = d3.select("body")
            .selectAll(".chart-tooltip")
            .data([null])
            .join("div")
            .attr("class", "chart-tooltip");

        const moveTooltip = event => {
            tooltip
                .style("left", `${event.pageX + 12}px`)
                .style("top", `${event.pageY - 24}px`);
        };

        // Initialize SVG canvas inside existing container
        const container = d3.select("#counterparty-bar-chart");
        container.selectAll("svg, .cp-empty-msg").remove();

        const svg = container.append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`);

        const titleText = svg.append("text")
            .attr("class", "chart-title")
            .attr("x", width / 2)
            .attr("y", 22)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "15.5px")
            .attr("font-weight", "700");

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const emptyText = container.append("p")
            .attr("class", "cp-empty-msg")
            .style("display", "none")
            .style("text-align", "center")
            .style("margin", "8px 0 0")
            .text("No hospitalisations match the selected filters.");

        // Populate Year and Road User filter controls
        const yearSelect = d3.select("#cp-year-select").html("");
        yearSelect.append("option").attr("value", "All").text("All Years (2011\u20132021)");
        years.forEach(y => yearSelect.append("option").attr("value", y).text(y));

        const ruSelect = d3.select("#cp-road-user-select").html("");
        ruSelect.append("option").attr("value", "All").text("All Road Users");
        roadUsers.forEach(ru => ruSelect.append("option").attr("value", ru).text(ru));

        const detailsBtn = d3.select("#cp-details-btn");
        const modeBadge = d3.select("#cp-mode-badge");

        // Sync select controls and badge with current state
        function syncControls() {
            yearSelect.property("value", state.year);
            ruSelect.property("value", state.roadUser);
            detailsBtn
                .classed("is-open", state.detailsOpen)
                .text(state.detailsOpen ? "Default View" : "Details");
            modeBadge.text(
                state.roadUser === "All"
                    ? "Road User: All Road Users"
                    : `Road User: ${state.roadUser}`
            );
        }

        // Toggle between default Pedal cyclist view and All Road Users detail view
        detailsBtn.on("click", () => {
            if (!state.detailsOpen) {
                state.detailsOpen = true;
                state.roadUser = "All";
            } else {
                state.detailsOpen = false;
                state.roadUser = defaultRoadUser;
            }
            syncControls();
            renderTreemap();
        });

        yearSelect.on("change", function () {
            state.year = this.value === "All" ? "All" : +this.value;
            renderTreemap();
        });

        ruSelect.on("change", function () {
            state.roadUser = this.value;
            state.detailsOpen = this.value === "All";
            syncControls();
            renderTreemap();
        });

        // Reset filters back to default Pedal cyclist and all years
        d3.select("#cp-reset-button").on("click", () => {
            state.year = "All";
            state.roadUser = defaultRoadUser;
            state.detailsOpen = false;
            syncControls();
            renderTreemap();
        });

        function formatCategoryLabel(name, boxW) {
            const maxChars = boxW < 135 ? 10 : 25;
            if (name.length <= maxChars) return name;
            return `${name.slice(0, maxChars).trimEnd()}\u2026`;
        }

        // Aggregate filtered records and render treemap tiles
        function renderTreemap() {
            const filtered = rawData.filter(d =>
                (state.year === "All" || d.year === state.year) &&
                (state.roadUser === "All" || d.roadUser === state.roadUser)
            );

            const yearLabel = state.year === "All" ? "2011\u20132021" : state.year;
            const ruLabel = state.roadUser === "All" ? "All Road Users" : state.roadUser;

            titleText.text(`Hospitalisations by Crash Counterparty (${ruLabel}, ${yearLabel})`);

            const grouped = Array.from(
                d3.rollup(
                    filtered,
                    v => ({
                        injuries: d3.sum(v, d => d.injuries),
                        bedDays: d3.sum(v, d => d.bedDays)
                    }),
                    d => d.counterparty
                ),
                ([name, stats]) => ({ name, ...stats })
            )
                .filter(d => d.injuries > 0)
                .sort((a, b) => d3.descending(a.injuries, b.injuries));

            const grandTotal = d3.sum(grouped, d => d.injuries);
            g.selectAll(".tm-cell").remove();

            if (grouped.length === 0 || grandTotal === 0) {
                emptyText.style("display", "block");
                return;
            }
            emptyText.style("display", "none");

            const root = d3.hierarchy({ children: grouped })
                .sum(d => d.injuries)
                .sort((a, b) => b.value - a.value);

            d3.treemap()
                .size([innerWidth, innerHeight])
                .paddingInner(3)
                .round(true)(root);

            const cells = g.selectAll(".tm-cell")
                .data(root.leaves(), d => d.data.name)
                .join("g")
                .attr("class", "tm-cell")
                .attr("transform", d => `translate(${d.x0},${d.y0})`);

            cells.append("rect")
                .attr("width", d => Math.max(0, d.x1 - d.x0))
                .attr("height", d => Math.max(0, d.y1 - d.y0))
                .attr("rx", 4)
                .attr("fill", d => colorScale(d.data.name))
                .attr("stroke", "#ffffff")
                .attr("stroke-width", 1.5)
                .style("cursor", "pointer")
                .on("mouseenter", (event, d) => {
                    g.selectAll(".tm-cell").style("opacity", 0.35);
                    d3.select(event.currentTarget.parentNode).style("opacity", 1);

                    const share = ((d.data.injuries / grandTotal) * 100).toFixed(1);
                    const avgDays = d.data.injuries > 0 ? (d.data.bedDays / d.data.injuries).toFixed(2) : "0.00";
                    tooltip
                        .style("opacity", 1)
                        .html(
                            `<strong>${d.data.name}</strong><br>` +
                            `Hospitalisations: <strong>${d.data.injuries.toLocaleString()}</strong> (${share}%)<br>` +
                            `Avg Bed Days: ${avgDays} days`
                        );
                    moveTooltip(event);
                })
                .on("mousemove", moveTooltip)
                .on("mouseleave", () => {
                    g.selectAll(".tm-cell").style("opacity", 1);
                    tooltip.style("opacity", 0);
                });

            cells.each(function (d) {
                const boxW = d.x1 - d.x0;
                const boxH = d.y1 - d.y0;
                if (boxW < 68 || boxH < 34) return;

                const share = ((d.data.injuries / grandTotal) * 100).toFixed(1);
                const cellG = d3.select(this);

                cellG.append("text")
                    .attr("x", 8)
                    .attr("y", 18)
                    .attr("fill", "#ffffff")
                    .attr("font-size", "12px")
                    .attr("font-weight", "700")
                    .attr("pointer-events", "none")
                    .text(formatCategoryLabel(d.data.name, boxW));

                if (boxH >= 48) {
                    cellG.append("text")
                        .attr("x", 8)
                        .attr("y", 34)
                        .attr("fill", "rgba(255,255,255,0.92)")
                        .attr("font-size", "11px")
                        .attr("font-weight", "500")
                        .attr("pointer-events", "none")
                        .text(`${d.data.injuries.toLocaleString()} (${share}%)`);
                }
            });
        }

        syncControls();
        renderTreemap();
    }
})();