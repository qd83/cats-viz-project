(() => {
    const tmWidth = 860;
    const tmHeight = 480;
    const headerHeight = 82; // Space for title, subtitle, and 2-group legend
    const chartHeight = tmHeight - headerHeight - 10;

    const DEFAULT_ROAD_USER = "Pedal cyclist";

    // Group counterparties into 2 parent categories (inspired by ABC News 2-group treemap)
    function getCrashGroup(counterparty) {
        const lower = (counterparty || "").toLowerCase();
        if (
            lower.includes("non-collision") ||
            lower.includes("single") ||
            lower.includes("fixed object") ||
            lower.includes("fall")
        ) {
            return "Single-vehicle & Fixed object";
        }
        return "Multi-vehicle & Other";
    }

    const groupColor = d3.scaleOrdinal()
        .domain(["Single-vehicle & Fixed object", "Multi-vehicle & Other"])
        .range(["#8ecae6", "#f4a261"]); // Soft purple & warm gold for high contrast with dark text

    d3.csv("data/crash_details.csv", d => ({
        year: +d.Year,
        roadUser: d["Road user"],
        counterparty: d.counterparty_classify,
        injuries: +d.Injury_Count
    })).then(data => {
        initTreemap(data);
    });

    function initTreemap(rawData) {
        const years = Array.from(new Set(rawData.map(d => d.year))).sort(d3.ascending);
        const roadUsers = Array.from(new Set(rawData.map(d => d.roadUser))).sort(d3.ascending);

        const defaultRU = roadUsers.includes(DEFAULT_ROAD_USER) ? DEFAULT_ROAD_USER : "All";

        const state = {
            year: "All",
            roadUser: defaultRU
        };

        // Shared tooltip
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

        // Setup SVG
        const container = d3.select("#counterparty-chart").html("");
        const svg = container.append("svg")
            .attr("viewBox", `0 0 ${tmWidth} ${tmHeight}`);

        const titleText = svg.append("text")
            .attr("x", 10)
            .attr("y", 22)
            .attr("fill", "#1a1a1a")
            .attr("font-size", "16px")
            .attr("font-weight", "700");

        const subtitleText = svg.append("text")
            .attr("x", 10)
            .attr("y", 42)
            .attr("fill", "#555555")
            .attr("font-size", "12.5px");

        // 2-Group Legend (centred above treemap)
        const legendItems = groupColor.domain();
        const legendG = svg.append("g")
            .attr("transform", `translate(${tmWidth / 2 - 210}, 56)`);

        legendItems.forEach((group, i) => {
            const item = legendG.append("g")
                .attr("transform", `translate(${i * 230}, 0)`);
            item.append("rect")
                .attr("width", 14)
                .attr("height", 14)
                .attr("fill", groupColor(group))
                .attr("stroke", "none").attr("rx", 2)
                .attr("stroke-width", 0.8);
            item.append("text")
                .attr("class", "tm-legend-text")
                .attr("x", 20)
                .attr("y", 11.5)
                .text(group);
        });

        const treemapG = svg.append("g")
            .attr("transform", `translate(10, ${headerHeight})`);

        const emptyText = svg.append("text")
            .attr("class", "cp-empty-msg")
            .attr("x", tmWidth / 2)
            .attr("y", headerHeight + chartHeight / 2)
            .attr("text-anchor", "middle")
            .style("display", "none")
            .text("No hospitalisations match the selected filters.");

        // Populate Year dropdown
        const yearSelect = d3.select("#cp-year-select").html("");
        yearSelect.append("option").attr("value", "All").text("All Years (2011–2021)");
        years.forEach(y => yearSelect.append("option").attr("value", y).text(y));
        yearSelect.on("change", function () {
            state.year = this.value === "All" ? "All" : +this.value;
            updateTreemap();
        });

        // Populate Road User dropdown (default: Pedal cyclist)
        const ruSelect = d3.select("#cp-road-user-select").html("");
        ruSelect.append("option").attr("value", "All").text("All Road Users");
        roadUsers.forEach(ru => ruSelect.append("option").attr("value", ru).text(ru));
        ruSelect.property("value", state.roadUser);
        ruSelect.on("change", function () {
            state.roadUser = this.value;
            updateTreemap();
        });

        // Reset button restores default story view (All Years + Pedal cyclist)
        d3.select("#cp-reset-button").on("click", () => {
            state.year = "All";
            state.roadUser = defaultRU;
            yearSelect.property("value", "All");
            ruSelect.property("value", defaultRU);
            updateTreemap();
        });

        // Helper to wrap text cleanly inside treemap rectangles
        function appendWrappedLabel(cellG, label, pctText, rectWidth, rectHeight) {
            if (rectWidth < 46 || rectHeight < 26) return;

            const words = label.split(/\s+/);
            const maxChars = Math.max(6, Math.floor((rectWidth - 12) / 6.8));
            const lines = [];
            let currentLine = "";

            words.forEach(word => {
                const testLine = currentLine ? `${currentLine} ${word}` : word;
                if (testLine.length <= maxChars) {
                    currentLine = testLine;
                } else {
                    if (currentLine) lines.push(currentLine);
                    currentLine = word;
                }
            });
            if (currentLine) lines.push(currentLine);

            const maxLines = Math.max(1, Math.floor((rectHeight - 14) / 15));
            const visibleLines = lines.slice(0, maxLines);

            const textEl = cellG.append("text")
                .attr("class", "tm-label")
                .attr("x", 7)
                .attr("y", 17);

            visibleLines.forEach((line, idx) => {
                textEl.append("tspan")
                    .attr("x", 7)
                    .attr("dy", idx === 0 ? 0 : 14)
                    .text(line);
            });

            // Show % share below label if there is enough vertical room
            if (rectHeight > visibleLines.length * 14 + 26) {
                cellG.append("text")
                    .attr("class", "tm-pct")
                    .attr("x", 7)
                    .attr("y", 17 + visibleLines.length * 14 + 4)
                    .text(pctText);
            }
        }

        function updateTreemap() {
            const filtered = rawData.filter(d =>
                (state.year === "All" || d.year === state.year) &&
                (state.roadUser === "All" || d.roadUser === state.roadUser)
            );

            const grandTotal = d3.sum(filtered, d => d.injuries);
            const yearLabel = state.year === "All" ? "2011–2021" : state.year;
            const ruLabel = state.roadUser === "All" ? "All Road Users" : state.roadUser;

            titleText.text(`Crash Mechanics by Counterparty: ${ruLabel} (${yearLabel})`);
            subtitleText.text(
                `Proportion of hospitalisations (${grandTotal.toLocaleString()} cases), grouped by single-vehicle vs. multi-vehicle impact.`
            );

            if (grandTotal === 0) {
                treemapG.selectAll("*").remove();
                emptyText.style("display", "block");
                return;
            }
            emptyText.style("display", "none");

            // Roll up by parent group -> counterparty
            const groupedMap = d3.rollup(
                filtered,
                v => d3.sum(v, d => d.injuries),
                d => getCrashGroup(d.counterparty),
                d => d.counterparty
            );

            const hierarchyData = {
                name: "root",
                children: Array.from(groupedMap, ([groupName, cpMap]) => ({
                    name: groupName,
                    children: Array.from(cpMap, ([cpName, total]) => ({
                        name: cpName,
                        group: groupName,
                        value: total,
                        share: (total / grandTotal) * 100
                    })).filter(d => d.value > 0)
                }))
            };

            const root = d3.hierarchy(hierarchyData)
                .sum(d => d.value)
                .sort((a, b) => b.value - a.value);

            d3.treemap()
                .size([tmWidth - 20, chartHeight])
                .paddingOuter(2)
                .paddingInner(2)
                .round(true)(root);

            treemapG.selectAll("*").remove();

            const cells = treemapG.selectAll(".tm-cell")
                .data(root.leaves())
                .join("g")
                .attr("class", "tm-cell")
                .attr("transform", d => `translate(${d.x0},${d.y0})`);

            cells.append("rect")
                .attr("width", d => Math.max(0, d.x1 - d.x0))
                .attr("height", d => Math.max(0, d.y1 - d.y0))
                .attr("fill", d => groupColor(d.data.group))
                .attr("stroke", "#ffffff").attr("rx", 3)
                .attr("stroke-width", 2)
                .on("mouseenter", (event, d) => {
                    treemapG.selectAll(".tm-cell rect").style("opacity", 0.45);
                    d3.select(event.currentTarget).style("opacity", 1);
                    tooltip
                        .style("opacity", 1)
                        .html(
                            `<strong>${d.data.name}</strong><br>` +
                            `Group: ${d.data.group}<br>` +
                            `Hospitalisations: ${d.data.value.toLocaleString()}<br>` +
                            `Share: ${d.data.share.toFixed(1)}%`
                        );
                    moveTooltip(event);
                })
                .on("mousemove", moveTooltip)
                .on("mouseleave", () => {
                    treemapG.selectAll(".tm-cell rect").style("opacity", 1);
                    tooltip.style("opacity", 0);
                });

            cells.each(function (d) {
                const w = d.x1 - d.x0;
                const h = d.y1 - d.y0;
                appendWrappedLabel(d3.select(this), d.data.name, `${d.data.share.toFixed(1)}%`, w, h);
            });
        }

        updateTreemap();
    }
})();