(() => {
    const tmWidth = 860;
    const tmHeight = 480;
    const headerHeight = 82;
    const chartHeight = tmHeight - headerHeight - 10;

    const DEFAULT_ROAD_USER = "Pedal cyclist";

    function isNonCollision(counterparty) {
        const lower = (counterparty || "").toLowerCase();
        return (
            lower.includes("non-collision") ||
            lower.includes("single-vehicle") ||
            lower.includes("fall")
        );
    }

    const categoryColor = d => (d ? "#8ecae6" : "#f4a261");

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

        // Legend highlighting Non-collision dominance vs. Collision & Other
        const legendItems = [
            { label: "Non-collision / Single-vehicle fall", color: "#8ecae6" },
            { label: "Collision & Other counterparties", color: "#f4a261" }
        ];

        const legendG = svg.append("g")
            .attr("transform", `translate(${tmWidth / 2 - 245}, 56)`);

        legendItems.forEach((itemData, i) => {
            const item = legendG.append("g")
                .attr("transform", `translate(${i * 255}, 0)`);
            item.append("rect")
                .attr("width", 14)
                .attr("height", 14)
                .attr("rx", 2)
                .attr("fill", itemData.color);
            item.append("text")
                .attr("class", "tm-legend-text")
                .attr("x", 20)
                .attr("y", 11.5)
                .text(itemData.label);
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

        const yearSelect = d3.select("#cp-year-select").html("");
        yearSelect.append("option").attr("value", "All").text("All Years (2011–2021)");
        years.forEach(y => yearSelect.append("option").attr("value", y).text(y));
        yearSelect.on("change", function () {
            state.year = this.value === "All" ? "All" : +this.value;
            updateTreemap();
        });

        const ruSelect = d3.select("#cp-road-user-select").html("");
        ruSelect.append("option").attr("value", "All").text("All Road Users");
        roadUsers.forEach(ru => ruSelect.append("option").attr("value", ru).text(ru));
        ruSelect.property("value", state.roadUser);
        ruSelect.on("change", function () {
            state.roadUser = this.value;
            updateTreemap();
        });

        d3.select("#cp-reset-button").on("click", () => {
            state.year = "All";
            state.roadUser = defaultRU;
            yearSelect.property("value", "All");
            ruSelect.property("value", defaultRU);
            updateTreemap();
        });

        function appendWrappedLabel(cellG, label, pctText, rectWidth, rectHeight, clipId) {
            if (rectWidth < 54 || rectHeight < 30) return;

            const words = label.split(/\s+/);
            const maxChars = Math.max(5, Math.floor((rectWidth - 14) / 7.2));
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

            const labelGroup = cellG.append("g")
                .attr("clip-path", `url(#${clipId})`);

            const textEl = labelGroup.append("text")
                .attr("class", "tm-label")
                .attr("x", 8)
                .attr("y", 18);

            visibleLines.forEach((line, idx) => {
                textEl.append("tspan")
                    .attr("x", 8)
                    .attr("dy", idx === 0 ? 0 : 14)
                    .text(line);
            });

            if (rectHeight > visibleLines.length * 14 + 26) {
                labelGroup.append("text")
                    .attr("class", "tm-pct")
                    .attr("x", 8)
                    .attr("y", 18 + visibleLines.length * 14 + 4)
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
                `Share of hospitalisations (${grandTotal.toLocaleString()} cases) across all counterparty categories.`
            );

            if (grandTotal === 0) {
                treemapG.selectAll("*").remove();
                emptyText.style("display", "block");
                return;
            }
            emptyText.style("display", "none");

            // Single unified hierarchy so the largest category dominates top-left
            const rollupMap = d3.rollup(
                filtered,
                v => d3.sum(v, d => d.injuries),
                d => d.counterparty
            );

            const hierarchyData = {
                name: "root",
                children: Array.from(rollupMap, ([cpName, total]) => ({
                    name: cpName,
                    dominant: isNonCollision(cpName),
                    value: total,
                    share: (total / grandTotal) * 100
                })).filter(d => d.value > 0)
            };

            const root = d3.hierarchy(hierarchyData)
                .sum(d => d.value)
                .sort((a, b) => b.value - a.value);

            d3.treemap()
                .tile(d3.treemapSquarify)
                .size([tmWidth - 20, chartHeight])
                .paddingOuter(2)
                .paddingInner(2.5)
                .round(true)(root);

            treemapG.selectAll("*").remove();

            const cells = treemapG.selectAll(".tm-cell")
                .data(root.leaves())
                .join("g")
                .attr("class", "tm-cell")
                .attr("transform", d => `translate(${d.x0},${d.y0})`);

            cells.each(function (d, i) {
                const w = Math.max(0, d.x1 - d.x0);
                const h = Math.max(0, d.y1 - d.y0);
                const clipId = `tm-clip-${i}`;
                const cell = d3.select(this);

                cell.append("clipPath")
                    .attr("id", clipId)
                    .append("rect")
                    .attr("width", Math.max(0, w - 4))
                    .attr("height", Math.max(0, h - 2));

                cell.append("rect")
                    .attr("width", w)
                    .attr("height", h)
                    .attr("rx", 3)
                    .attr("fill", categoryColor(d.data.dominant))
                    .attr("stroke", "#ffffff")
                    .attr("stroke-width", 2)
                    .on("mouseenter", event => {
                        treemapG.selectAll(".tm-cell rect").style("opacity", 0.45);
                        d3.select(event.currentTarget).style("opacity", 1);
                        tooltip
                            .style("opacity", 1)
                            .html(
                                `<strong>${d.data.name}</strong><br>` +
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

                appendWrappedLabel(cell, d.data.name, `${d.data.share.toFixed(1)}%`, w, h, clipId);
            });
        }

        updateTreemap();
    }
})();