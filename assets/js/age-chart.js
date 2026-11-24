(() => {
    const agMargin = { top: 78, right: 24, bottom: 55, left: 68 };
    const agWidth = 580;
    const agHeight = 420;
    const agInnerWidth = agWidth - agMargin.left - agMargin.right;
    const agInnerHeight = agHeight - agMargin.top - agMargin.bottom;

    const AGE_ORDER = ["0-7", "8-16", "17-25", "26-39", "40-64", "65-74", "75+"];
    const SEX_KEYS = ["Male", "Female"];
    const DEFAULT_ROAD_USER = "Pedal cyclist";
    const DEFAULT_STORY_YEAR = "2019-2020";

    d3.csv("data/crash_details.csv", d => ({
        year: +d.Year,
        ageGroup: d.Age_Group,
        sex: d.Sex,
        roadUser: d["Road user"],
        counterparty: d.counterparty_classify,
        injuries: +d.Injury_Count,
        bedDays: +d.Total_bed_days
    })).then(data => {
        const cleanData = data.filter(
            d =>
                AGE_ORDER.includes(d.ageGroup) &&
                SEX_KEYS.includes(d.sex) &&
                d.counterparty
        );
        initAgeChart(cleanData);
    });

    function matchesYear(rowYear, selectedYear) {
        if (selectedYear === "All") return true;
        if (selectedYear === "2019-2020") return rowYear === 2019 || rowYear === 2020;
        return rowYear === selectedYear;
    }

    function formatYearLabel(selectedYear) {
        if (selectedYear === "All") return "2011–2021";
        if (selectedYear === "2019-2020") return "2019–2020";
        return String(selectedYear);
    }

    function initAgeChart(rawData) {
        const years = Array.from(new Set(rawData.map(d => d.year))).sort(d3.ascending);
        const roadUsers = Array.from(new Set(rawData.map(d => d.roadUser))).sort(d3.ascending);
        const counterparties = Array.from(new Set(rawData.map(d => d.counterparty))).sort(d3.ascending);

        const storyRoadUser = roadUsers.includes(DEFAULT_ROAD_USER) ? DEFAULT_ROAD_USER : "All";
        const storyCounterparty =
            counterparties.find(c => c.toLowerCase().includes("non-collision")) || "All";

        const state = {
            mode: "story", // "story" (default: cyclist non-collision 2019-2020) | "details"
            year: DEFAULT_STORY_YEAR,
            roadUser: storyRoadUser,
            counterparty: storyCounterparty
        };

        const sexColor = d3.scaleOrdinal()
            .domain(SEX_KEYS)
            .range(["#4e79a7", "#e15759"]);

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
        const container = d3.select("#age-bar-chart").html("");
        const svg = container.append("svg")
            .attr("viewBox", `0 0 ${agWidth} ${agHeight}`);

        const g = svg.append("g")
            .attr("transform", `translate(${agMargin.left},${agMargin.top})`);

        g.append("text")
            .attr("class", "chart-title")
            .attr("x", agInnerWidth / 2)
            .attr("y", -54)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "15px")
            .attr("font-weight", "700")
            .text("Hospitalisations by Age & Gender");

        const subtitleText = g.append("text")
            .attr("x", agInnerWidth / 2)
            .attr("y", -36)
            .attr("text-anchor", "middle")
            .attr("fill", "#555555")
            .attr("font-size", "12px")
            .attr("font-weight", "500");

        // Inline Gender Legend
        const legendG = g.append("g")
            .attr("transform", `translate(${agInnerWidth / 2 - 75}, -20)`);

        SEX_KEYS.forEach((sex, i) => {
            const item = legendG.append("g")
                .attr("transform", `translate(${i * 85}, 0)`);
            item.append("rect")
                .attr("width", 11)
                .attr("height", 11)
                .attr("rx", 2)
                .attr("fill", sexColor(sex));
            item.append("text")
                .attr("x", 16)
                .attr("y", 9.5)
                .attr("font-size", "12px")
                .attr("font-weight", "600")
                .attr("fill", "#333333")
                .text(sex);
        });

        const gridGroup = g.append("g").attr("class", "ag-grid");
        const xAxisGroup = g.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${agInnerHeight})`);
        const yAxisGroup = g.append("g").attr("class", "y-axis");
        const barsGroup = g.append("g").attr("class", "ag-bars");

        const emptyText = g.append("text")
            .attr("class", "cp-empty-msg")
            .attr("x", agInnerWidth / 2)
            .attr("y", agInnerHeight / 2)
            .attr("text-anchor", "middle")
            .style("display", "none")
            .text("No hospitalisations match the selected filters.");

        g.append("text")
            .attr("class", "axis-label")
            .attr("x", agInnerWidth / 2)
            .attr("y", agInnerHeight + 42)
            .attr("text-anchor", "middle")
            .attr("fill", "#2a2a2a")
            .attr("font-size", "12.5px")
            .attr("font-weight", "600")
            .text("Age Group");

        g.append("text")
            .attr("class", "axis-label")
            .attr("transform", "rotate(-90)")
            .attr("x", -agInnerHeight / 2)
            .attr("y", -52)
            .attr("text-anchor", "middle")
            .attr("fill", "#2a2a2a")
            .attr("font-size", "12.5px")
            .attr("font-weight", "600")
            .text("Hospitalisations");

        // Controls
        const detailsBtn = d3.select("#ag-details-btn");
        const modeBadge = d3.select("#ag-mode-badge");
        const freestyleControls = d3.select("#ag-freestyle-controls");

        const yearSelect = d3.select("#ag-year-select").html("");
        yearSelect.append("option").attr("value", "All").text("All Years (2011–2021)");
        yearSelect.append("option").attr("value", "2019-2020").text("2019–2020");
        years.forEach(y => yearSelect.append("option").attr("value", y).text(y));

        const ruSelect = d3.select("#ag-road-user-select").html("");
        ruSelect.append("option").attr("value", "All").text("All Road Users");
        roadUsers.forEach(ru => ruSelect.append("option").attr("value", ru).text(ru));

        const cpSelect = d3.select("#ag-counterparty-select").html("");
        cpSelect.append("option").attr("value", "All").text("All Counterparties");
        counterparties.forEach(cp => cpSelect.append("option").attr("value", cp).text(cp));

        function syncControlUI() {
            yearSelect.property("value", state.year);
            ruSelect.property("value", state.roadUser);
            cpSelect.property("value", state.counterparty);

            if (state.mode === "story") {
                freestyleControls.style("display", "none");
                detailsBtn
                    .classed("is-open", false)
                    .text("Details & Explore All");
                modeBadge.text(`Story Focus: ${storyRoadUser} • ${storyCounterparty} (2019–2020)`);
            } else {
                freestyleControls.style("display", "flex");
                detailsBtn
                    .classed("is-open", true)
                    .text("Back to Story View");
                modeBadge.text("Details Mode: Overall View & Freestyle Filters");
            }
        }

        // Toggle between Default Story View (2019-2020) and Overall Freestyle Details Mode
        detailsBtn.on("click", () => {
            if (state.mode === "story") {
                state.mode = "details";
                state.year = "All";
                state.roadUser = "All";
                state.counterparty = "All";
            } else {
                state.mode = "story";
                state.year = DEFAULT_STORY_YEAR;
                state.roadUser = storyRoadUser;
                state.counterparty = storyCounterparty;
            }
            syncControlUI();
            updateChart();
        });

        yearSelect.on("change", function () {
            state.year =
                this.value === "All" || this.value === "2019-2020"
                    ? this.value
                    : +this.value;
            updateChart();
        });

        ruSelect.on("change", function () {
            state.roadUser = this.value;
            updateChart();
        });

        cpSelect.on("change", function () {
            state.counterparty = this.value;
            updateChart();
        });

        d3.select("#ag-reset-button").on("click", () => {
            state.year = "All";
            state.roadUser = "All";
            state.counterparty = "All";
            syncControlUI();
            updateChart();
        });

        function updateKPIs(subset, contextLabel) {
            const totalInjuries = d3.sum(subset, d => d.injuries);
            const totalBedDays = d3.sum(subset, d => d.bedDays);
            const avgBedDays = totalInjuries > 0 ? (totalBedDays / totalInjuries).toFixed(2) : "--";

            d3.select("#ag-total-cases").text(totalInjuries.toLocaleString());
            d3.select("#ag-total-context").text(contextLabel);
            d3.select("#ag-avg-bed-days").text(avgBedDays === "--" ? "--" : `${avgBedDays} days`);
            d3.select("#ag-kpi-context").text(contextLabel);
        }

        function updateChart() {
            const filtered = rawData.filter(d =>
                matchesYear(d.year, state.year) &&
                (state.roadUser === "All" || d.roadUser === state.roadUser) &&
                (state.counterparty === "All" || d.counterparty === state.counterparty)
            );

            const yearLabel = formatYearLabel(state.year);
            const ruLabel = state.roadUser === "All" ? "All Road Users" : state.roadUser;
            const cpLabel = state.counterparty === "All" ? "All Counterparties" : state.counterparty;

            const shortCp = cpLabel.length > 26 ? `${cpLabel.slice(0, 25)}…` : cpLabel;
            const defaultContext =
                state.counterparty === "All"
                    ? `${ruLabel} (${yearLabel})`
                    : `${ruLabel} • ${shortCp} (${yearLabel})`;

            subtitleText.text(`${ruLabel} • ${cpLabel} (${yearLabel})`);

            const byAge = AGE_ORDER.map(ageGroup => {
                const rows = filtered.filter(d => d.ageGroup === ageGroup);
                const male = d3.sum(rows.filter(d => d.sex === "Male"), d => d.injuries);
                const female = d3.sum(rows.filter(d => d.sex === "Female"), d => d.injuries);
                const total = male + female;
                const bedDays = d3.sum(rows, d => d.bedDays);
                return {
                    ageGroup,
                    Male: male,
                    Female: female,
                    total,
                    avgBedDays: total > 0 ? bedDays / total : 0
                };
            });

            const maxTotal = d3.max(byAge, d => d.total) || 0;
            emptyText.style("display", maxTotal > 0 ? "none" : "block");

            const stackedSeries = d3.stack().keys(SEX_KEYS)(byAge);

            const xScale = d3.scaleBand()
                .domain(AGE_ORDER)
                .range([0, agInnerWidth])
                .padding(0.25);

            const yScale = d3.scaleLinear()
                .domain([0, maxTotal || 1])
                .nice()
                .range([agInnerHeight, 0]);

            const t = svg.transition().duration(450).ease(d3.easeCubicOut);

            gridGroup.transition(t)
                .call(d3.axisLeft(yScale).ticks(6).tickSize(-agInnerWidth).tickFormat(""))
                .call(sel => sel.select(".domain").remove())
                .selectAll("line")
                .attr("stroke", "#e9ecef")
                .attr("stroke-dasharray", "3,3");

            xAxisGroup.transition(t).call(d3.axisBottom(xScale));
            yAxisGroup.transition(t).call(d3.axisLeft(yScale).ticks(6).tickFormat(d3.format(",")));

            const layers = barsGroup.selectAll(".ag-layer")
                .data(stackedSeries, d => d.key)
                .join("g")
                .attr("class", "ag-layer")
                .attr("fill", d => sexColor(d.key));

            layers.selectAll("rect")
                .data(d => d.map(seg => ({ ...seg, sex: d.key })), d => d.data.ageGroup)
                .join(
                    enter => enter.append("rect")
                        .attr("class", "ag-bar")
                        .attr("x", d => xScale(d.data.ageGroup))
                        .attr("width", xScale.bandwidth())
                        .attr("y", agInnerHeight)
                        .attr("height", 0)
                        .call(sel => sel.transition(t)
                            .attr("y", d => yScale(d[1]))
                            .attr("height", d => Math.max(0, yScale(d[0]) - yScale(d[1])))),
                    update => update
                        .call(sel => sel.transition(t)
                            .attr("x", d => xScale(d.data.ageGroup))
                            .attr("width", xScale.bandwidth())
                            .attr("y", d => yScale(d[1]))
                            .attr("height", d => Math.max(0, yScale(d[0]) - yScale(d[1])))),
                    exit => exit.remove()
                )
                .on("mouseenter", (event, d) => {
                    const hoveredAge = d.data.ageGroup;
                    barsGroup.selectAll(".ag-bar")
                        .style("opacity", b => (b.data.ageGroup === hoveredAge ? 1 : 0.3));

                    const ageSubset = filtered.filter(r => r.ageGroup === hoveredAge);
                    updateKPIs(ageSubset, `Age ${hoveredAge} • ${defaultContext}`);

                    const malePct = d.data.total > 0 ? ((d.data.Male / d.data.total) * 100).toFixed(1) : "0.0";
                    const femalePct = d.data.total > 0 ? ((d.data.Female / d.data.total) * 100).toFixed(1) : "0.0";

                    tooltip
                        .style("opacity", 1)
                        .html(
                            `<strong>Age Group: ${hoveredAge}</strong> (${yearLabel})<br>` +
                            `Road User: ${ruLabel}<br>` +
                            `Counterparty: ${cpLabel}<br>` +
                            `Total Cases: ${d.data.total.toLocaleString()}<br>` +
                            `Male: ${d.data.Male.toLocaleString()} (${malePct}%)<br>` +
                            `Female: ${d.data.Female.toLocaleString()} (${femalePct}%)<br>` +
                            `Avg Bed Days: ${d.data.avgBedDays.toFixed(2)} days`
                        );
                    moveTooltip(event);
                })
                .on("mousemove", moveTooltip)
                .on("mouseleave", () => {
                    barsGroup.selectAll(".ag-bar").style("opacity", 1);
                    tooltip.style("opacity", 0);
                    updateKPIs(filtered, defaultContext);
                });

            updateKPIs(filtered, defaultContext);
        }

        syncControlUI();
        updateChart();
    }
})();