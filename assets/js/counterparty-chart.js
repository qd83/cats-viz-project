(() => {
    const cpMargin = { top: 45, right: 110, bottom: 50, left: 225 };
    const cpWidth = 860;
    const cpHeight = 460;
    const cpInnerWidth = cpWidth - cpMargin.left - cpMargin.right;
    const cpInnerHeight = cpHeight - cpMargin.top - cpMargin.bottom;

    const AGE_ORDER = ["0-7", "8-16", "17-25", "26-39", "40-64", "65-74", "75+"];

    d3.csv("data/crash_details.csv", d => ({
        year: +d.Year,
        ageGroup: d.Age_Group,
        sex: d.Sex,
        roadUser: d["Road user"],
        counterparty: d.counterparty_classify,
        injuries: +d.Injury_Count,
        bedDays: +d.Total_bed_days
    })).then(data => {
        initCounterpartyChart(data);
    });

    function initCounterpartyChart(rawData) {
        const years = Array.from(new Set(rawData.map(d => d.year))).sort(d3.ascending);
        const roadUsers = Array.from(new Set(rawData.map(d => d.roadUser))).sort(d3.ascending);
        const counterparties = Array.from(new Set(rawData.map(d => d.counterparty))).sort(d3.ascending);
        const ageGroups = Array.from(new Set(rawData.map(d => d.ageGroup)))
            .sort((a, b) => AGE_ORDER.indexOf(a) - AGE_ORDER.indexOf(b));

        const state = {
            year: "All",
            roadUsers: new Set(roadUsers),
            counterparties: new Set(counterparties),
            ageGroups: new Set(ageGroups)
        };

        const colorScale = d3.scaleOrdinal()
            .domain(counterparties)
            .range([
                "#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f",
                "#edc948", "#b07aa1", "#ff9da7", "#9c755f"
            ]);

        const svg = d3.select("#counterparty-bar-chart")
            .append("svg")
            .attr("viewBox", `0 0 ${cpWidth} ${cpHeight}`);

        const g = svg.append("g")
            .attr("transform", `translate(${cpMargin.left},${cpMargin.top})`);

        const titleText = g.append("text")
            .attr("class", "chart-title")
            .attr("x", cpInnerWidth / 2)
            .attr("y", -18)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "16px")
            .attr("font-weight", "700");

        const gridGroup = g.append("g").attr("class", "cp-grid");
        const xAxisGroup = g.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${cpInnerHeight})`);
        const yAxisGroup = g.append("g").attr("class", "y-axis");
        const barsGroup = g.append("g").attr("class", "cp-bars");
        const labelsGroup = g.append("g").attr("class", "cp-labels");

        // Reuse shared tooltip container from visualization.css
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

        const emptyText = g.append("text")
            .attr("class", "cp-empty-msg")
            .attr("x", cpInnerWidth / 2)
            .attr("y", cpInnerHeight / 2)
            .attr("text-anchor", "middle")
            .style("display", "none")
            .text("No hospitalisations match the selected filters.");

        g.append("text")
            .attr("class", "axis-label")
            .attr("x", cpInnerWidth / 2)
            .attr("y", cpInnerHeight + 42)
            .attr("text-anchor", "middle")
            .attr("fill", "#2a2a2a")
            .attr("font-size", "13px")
            .attr("font-weight", "600")
            .text("Number of Hospitalisations");

        const yearSelect = d3.select("#cp-year-select");
        yearSelect.append("option").attr("value", "All").text("All Years (2011–2021)");
        years.forEach(y => yearSelect.append("option").attr("value", y).text(y));
        yearSelect.on("change", function () {
            state.year = this.value === "All" ? "All" : +this.value;
            updateChart();
        });

        // Reusable setup for checkbox dropdown filters
        function setupCheckboxDropdown({ dropdownId, toggleId, menuId, listId, textId, allBtnId, noneBtnId, items, selectedSet, labelAll, labelShort, useSwatch = false }) {
            const list = d3.select(`#${listId}`).html("");
            const dropdown = d3.select(`#${dropdownId}`);
            const toggleBtn = d3.select(`#${toggleId}`);

            const updateLabel = () => {
                const count = selectedSet.size;
                d3.select(`#${textId}`).text(
                    count === items.length ? `${labelAll} (${count})` :
                    count === 0 ? `No ${labelShort} (0)` : `${labelShort} (${count}/${items.length})`
                );
            };

            items.forEach(item => {
                const row = list.append("label").attr("class", "checkbox-item");
                row.append("input")
                    .attr("type", "checkbox")
                    .property("checked", true)
                    .on("change", function () {
                        this.checked ? selectedSet.add(item) : selectedSet.delete(item);
                        updateLabel();
                        updateChart();
                    });
                if (useSwatch) {
                    row.append("span")
                        .attr("class", "color-swatch")
                        .style("background-color", colorScale(item));
                }
                row.append("span").attr("class", "category-name").text(item);
            });

            const toggleAll = select => {
                items.forEach(v => select ? selectedSet.add(v) : selectedSet.delete(v));
                list.selectAll("input[type='checkbox']").property("checked", select);
                updateLabel();
                updateChart();
            };

            d3.select(`#${allBtnId}`).on("click", () => toggleAll(true));
            d3.select(`#${noneBtnId}`).on("click", () => toggleAll(false));

            toggleBtn.on("click", event => {
                event.stopPropagation();
                const isOpen = dropdown.classed("open");
                d3.selectAll("#counterparty-section .multiselect-dropdown").classed("open", false);
                dropdown.classed("open", !isOpen);
                toggleBtn.attr("aria-expanded", !isOpen);
            });

            d3.select(`#${menuId}`).on("click", event => event.stopPropagation());
            updateLabel();
        }

        setupCheckboxDropdown({
            dropdownId: "cp-road-user-dropdown", toggleId: "cp-road-user-toggle",
            menuId: "cp-road-user-menu", listId: "cp-road-user-list", textId: "cp-road-user-text",
            allBtnId: "cp-road-user-all", noneBtnId: "cp-road-user-none",
            items: roadUsers, selectedSet: state.roadUsers,
            labelAll: "All Road Users", labelShort: "Road Users"
        });

        setupCheckboxDropdown({
            dropdownId: "cp-counterparty-dropdown", toggleId: "cp-counterparty-toggle",
            menuId: "cp-counterparty-menu", listId: "cp-counterparty-list", textId: "cp-counterparty-text",
            allBtnId: "cp-counterparty-all", noneBtnId: "cp-counterparty-none",
            items: counterparties, selectedSet: state.counterparties,
            labelAll: "All Counterparties", labelShort: "Counterparties", useSwatch: true
        });

        setupCheckboxDropdown({
            dropdownId: "cp-age-dropdown", toggleId: "cp-age-toggle",
            menuId: "cp-age-menu", listId: "cp-age-list", textId: "cp-age-text",
            allBtnId: "cp-age-all", noneBtnId: "cp-age-none",
            items: ageGroups, selectedSet: state.ageGroups,
            labelAll: "All Ages", labelShort: "Ages"
        });

        document.addEventListener("click", () => {
            d3.selectAll("#counterparty-section .multiselect-dropdown").classed("open", false);
            d3.selectAll("#counterparty-section .dropdown-toggle").attr("aria-expanded", "false");
        });
        // Reset all filters back to overall view
        d3.select("#cp-reset-button").on("click", () => {
            state.year = "All";
            yearSelect.property("value", "All");

            roadUsers.forEach(v => state.roadUsers.add(v));
            counterparties.forEach(v => state.counterparties.add(v));
            ageGroups.forEach(v => state.ageGroups.add(v));

            d3.selectAll("#counterparty-section input[type='checkbox']").property("checked", true);
            d3.select("#cp-road-user-text").text(`All Road Users (${roadUsers.length})`);
            d3.select("#cp-counterparty-text").text(`All Counterparties (${counterparties.length})`);
            d3.select("#cp-age-text").text(`All Ages (${ageGroups.length})`);

            updateChart();
        });

        function updateChart() {
            const filtered = rawData.filter(d =>
                (state.year === "All" || d.year === state.year) &&
                state.roadUsers.has(d.roadUser) &&
                state.counterparties.has(d.counterparty) &&
                state.ageGroups.has(d.ageGroup)
            );

            const grandTotal = d3.sum(filtered, d => d.injuries);
            const aggregated = Array.from(
                d3.rollup(filtered, v => d3.sum(v, d => d.injuries), d => d.counterparty),
                ([counterparty, total]) => ({
                    counterparty,
                    total,
                    share: grandTotal > 0 ? (total / grandTotal) * 100 : 0
                })
            ).sort((a, b) => d3.descending(a.total, b.total));

            const yearLabel = state.year === "All" ? "2011–2021" : state.year;
            titleText.text(`Hospitalisations by Crash Counterparty (${yearLabel})`);

            emptyText.style("display", aggregated.length > 0 ? "none" : "block");

            const xScale = d3.scaleLinear()
                .domain([0, d3.max(aggregated, d => d.total) || 1])
                .nice()
                .range([0, cpInnerWidth]);

            const yScale = d3.scaleBand()
                .domain(aggregated.map(d => d.counterparty))
                .range([0, cpInnerHeight])
                .padding(0.25);

            const t = svg.transition().duration(450).ease(d3.easeCubicOut);

            gridGroup.transition(t)
                .call(d3.axisBottom(xScale).ticks(6).tickSize(cpInnerHeight).tickFormat(""))
                .call(sel => sel.select(".domain").remove())
                .selectAll("line")
                .attr("stroke", "#e9ecef")
                .attr("stroke-dasharray", "3,3");

            xAxisGroup.transition(t).call(d3.axisBottom(xScale).ticks(6).tickFormat(d3.format(",")));
            yAxisGroup.transition(t).call(d3.axisLeft(yScale));

            barsGroup.selectAll(".cp-bar")
                .data(aggregated, d => d.counterparty)
                .join(
                    enter => enter.append("rect")
                        .attr("class", "cp-bar")
                        .attr("x", 0)
                        .attr("y", d => yScale(d.counterparty))
                        .attr("height", yScale.bandwidth())
                        .attr("width", 0)
                        .attr("fill", d => colorScale(d.counterparty))
                        .attr("rx", 3)
                        .call(sel => sel.transition(t).attr("width", d => xScale(d.total))),
                    update => update
                        .call(sel => sel.transition(t)
                            .attr("y", d => yScale(d.counterparty))
                            .attr("height", yScale.bandwidth())
                            .attr("width", d => xScale(d.total))),
                    exit => exit
                        .call(sel => sel.transition(t).attr("width", 0).remove())
                )
                .on("mouseenter", (event, d) => {
                    barsGroup.selectAll(".cp-bar").style("opacity", 0.35);
                    d3.select(event.currentTarget).style("opacity", 1);
                    tooltip
                        .style("opacity", 1)
                        .html(
                            `<strong>${d.counterparty}</strong><br>` +
                            `Hospitalisations: ${d.total.toLocaleString()}<br>` +
                            `Share: ${d.share.toFixed(1)}%`
                        );
                    moveTooltip(event);
                })
                .on("mousemove", moveTooltip)
                .on("mouseleave", () => {
                    barsGroup.selectAll(".cp-bar").style("opacity", 1);
                    tooltip.style("opacity", 0);
                });

            labelsGroup.selectAll(".cp-value-label")
                .data(aggregated, d => d.counterparty)
                .join(
                    enter => enter.append("text")
                        .attr("class", "cp-value-label")
                        .attr("x", d => xScale(d.total) + 6)
                        .attr("y", d => yScale(d.counterparty) + yScale.bandwidth() / 2)
                        .attr("dy", "0.35em")
                        .style("opacity", 0)
                        .text(d => `${d.total.toLocaleString()} (${d.share.toFixed(1)}%)`)
                        .call(sel => sel.transition(t).style("opacity", 1)),
                    update => update
                        .text(d => `${d.total.toLocaleString()} (${d.share.toFixed(1)}%)`)
                        .call(sel => sel.transition(t)
                            .attr("x", d => xScale(d.total) + 6)
                            .attr("y", d => yScale(d.counterparty) + yScale.bandwidth() / 2)),
                    exit => exit.remove()
                );
        }

        updateChart();
    }
})();