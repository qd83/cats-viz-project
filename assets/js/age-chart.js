(() => {
    const margin = { top: 68, right: 64, bottom: 52, left: 205 };
    const width = 660;
    const height = 420;
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const AGE_ORDER = ["0-7", "8-16", "17-25", "26-39", "40-64", "65-74", "75+"];
    const COLOR_ABOVE = "#e76f51"; // Warm coral for above-average severity
    const COLOR_BELOW = "#4e79a7"; // Steel blue for at/below-average severity

    d3.csv("data/crash_details.csv", d => ({
        roadUser: d["Road user"],
        ageGroup: d.Age_Group,
        counterparty: d.counterparty_classify,
        injuries: +d.Injury_Count,
        bedDays: +d.Total_bed_days
    })).then(data => {
        const cleanData = data.filter(
            d =>
                d.counterparty &&
                AGE_ORDER.includes(d.ageGroup) &&
                !isNaN(d.injuries) &&
                !isNaN(d.bedDays)
        );
        initSeverityLollipop(cleanData);
    });

    function truncateLabel(text, maxLen = 28) {
        return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
    }

    function initSeverityLollipop(rawData) {
        const roadUsers = Array.from(new Set(rawData.map(d => d.roadUser))).sort(d3.ascending);

        const state = {
            roadUser: "All",
            ageGroup: "All"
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
        const container = d3.select("#age-bar-chart").html("");
        const svg = container.append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`);

        const g = svg.append("g")
            .attr("transform", `translate(${margin.left},${margin.top})`);

        const titleText = svg.append("text")
            .attr("class", "chart-title")
            .attr("x", width / 2)
            .attr("y", 22)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "15px")
            .attr("font-weight", "700");

        // Inline Legend
        const legendItems = [
            { label: "Above Overall Avg", color: COLOR_ABOVE },
            { label: "At / Below Overall Avg", color: COLOR_BELOW }
        ];
        const legendG = svg.append("g")
            .attr("transform", `translate(${width / 2 - 145}, 34)`);

        legendItems.forEach((item, i) => {
            const row = legendG.append("g")
                .attr("transform", `translate(${i * 155}, 0)`);
            row.append("circle")
                .attr("cx", 6)
                .attr("cy", 6)
                .attr("r", 5)
                .attr("fill", item.color);
            row.append("text")
                .attr("x", 16)
                .attr("y", 10)
                .attr("font-size", "11.5px")
                .attr("font-weight", "600")
                .attr("fill", "#333333")
                .text(item.label);
        });

        const gridGroup = g.append("g").attr("class", "ag-grid");
        const xAxisGroup = g.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${innerHeight})`);
        const yAxisGroup = g.append("g").attr("class", "y-axis");

        // Overall average vertical reference line
        const avgLineGroup = g.append("g").attr("class", "avg-ref-group");
        const avgLine = avgLineGroup.append("line")
            .attr("y1", -4)
            .attr("y2", innerHeight)
            .attr("stroke", "#444444")
            .attr("stroke-width", 1.5)
            .attr("stroke-dasharray", "4,4");

        const avgLabel = avgLineGroup.append("text")
            .attr("y", -8)
            .attr("text-anchor", "middle")
            .attr("font-size", "11px")
            .attr("font-weight", "700")
            .attr("fill", "#333333");

        const lollipopGroup = g.append("g").attr("class", "ag-lollipops");

        const emptyText = g.append("text")
            .attr("class", "cp-empty-msg")
            .attr("x", innerWidth / 2)
            .attr("y", innerHeight / 2)
            .attr("text-anchor", "middle")
            .style("display", "none")
            .text("No hospitalisations match the selected filters.");

        g.append("text")
            .attr("class", "axis-label")
            .attr("x", innerWidth / 2)
            .attr("y", innerHeight + 40)
            .attr("text-anchor", "middle")
            .attr("fill", "#2a2a2a")
            .attr("font-size", "12.5px")
            .attr("font-weight", "600")
            .text("Average Recovery Time (Bed Days per Case)");

        // Populate Road User dropdown
        const ruSelect = d3.select("#ag-road-user-select").html("");
        ruSelect.append("option").attr("value", "All").text("All Road Users");
        roadUsers.forEach(ru => ruSelect.append("option").attr("value", ru).text(ru));
        ruSelect.on("change", function () {
            state.roadUser = this.value;
            updateChart();
        });

        // Populate Age Group dropdown
        const ageSelect = d3.select("#ag-age-group-select").html("");
        ageSelect.append("option").attr("value", "All").text("All Age Groups");
        AGE_ORDER.forEach(ag => ageSelect.append("option").attr("value", ag).text(ag));
        ageSelect.on("change", function () {
            state.ageGroup = this.value;
            updateChart();
        });

        // Reset button
        d3.select("#ag-reset-button").on("click", () => {
            state.roadUser = "All";
            state.ageGroup = "All";
            ruSelect.property("value", "All");
            ageSelect.property("value", "All");
            updateChart();
        });

        function updateKPIs(cases, bedDays, contextLabel) {
            const avg = cases > 0 ? (bedDays / cases).toFixed(2) : "--";
            d3.select("#ag-total-cases").text(cases.toLocaleString());
            d3.select("#ag-total-context").text(contextLabel);
            d3.select("#ag-avg-bed-days").text(avg === "--" ? "--" : `${avg} days`);
            d3.select("#ag-kpi-context").text(contextLabel);
        }

        function updateChart() {
            const filtered = rawData.filter(d =>
                (state.roadUser === "All" || d.roadUser === state.roadUser) &&
                (state.ageGroup === "All" || d.ageGroup === state.ageGroup)
            );

            const ruLabel = state.roadUser === "All" ? "All Road Users" : state.roadUser;
            const ageLabel = state.ageGroup === "All" ? "All Ages" : `Age ${state.ageGroup}`;
            const defaultContext = `${ruLabel} • ${ageLabel}`;

            titleText.text(`Injury Severity by Crash Type: ${ruLabel} (${ageLabel}, 2011–2021)`);

            const overallCases = d3.sum(filtered, d => d.injuries);
            const overallBedDays = d3.sum(filtered, d => d.bedDays);
            const overallAvg = overallCases > 0 ? overallBedDays / overallCases : 0;

            const byCounterparty = Array.from(
                d3.rollup(
                    filtered,
                    v => {
                        const cases = d3.sum(v, d => d.injuries);
                        const bedDays = d3.sum(v, d => d.bedDays);
                        return {
                            cases,
                            bedDays,
                            avgBedDays: cases > 0 ? bedDays / cases : 0
                        };
                    },
                    d => d.counterparty
                ),
                ([counterparty, metrics]) => ({ counterparty, ...metrics })
            )
                .filter(d => d.cases > 0)
                .sort((a, b) => d3.descending(a.avgBedDays, b.avgBedDays));

            updateKPIs(overallCases, overallBedDays, defaultContext);

            if (byCounterparty.length === 0) {
                lollipopGroup.selectAll("*").remove();
                avgLineGroup.style("display", "none");
                emptyText.style("display", "block");
                return;
            }

            emptyText.style("display", "none");
            avgLineGroup.style("display", null);

            const maxAvg = d3.max(byCounterparty, d => d.avgBedDays) || 1;

            const xScale = d3.scaleLinear()
                .domain([0, maxAvg * 1.15])
                .nice()
                .range([0, innerWidth]);

            const yScale = d3.scaleBand()
                .domain(byCounterparty.map(d => d.counterparty))
                .range([0, innerHeight])
                .padding(0.32);

            const t = svg.transition().duration(450).ease(d3.easeCubicOut);

            // Vertical gridlines
            gridGroup.transition(t)
                .call(d3.axisBottom(xScale).ticks(6).tickSize(innerHeight).tickFormat(""))
                .call(sel => sel.select(".domain").remove())
                .selectAll("line")
                .attr("stroke", "#e9ecef")
                .attr("stroke-dasharray", "3,3");

            xAxisGroup.transition(t)
                .call(d3.axisBottom(xScale).ticks(6).tickFormat(d => `${d}d`));

            yAxisGroup.transition(t)
                .call(d3.axisLeft(yScale).tickFormat(d => truncateLabel(d)))
                .selectAll("text")
                .attr("font-size", "11.5px")
                .attr("fill", "#2a2a2a");

            // Update overall average line
            const avgX = xScale(overallAvg);
            const clampedLabelX = Math.min(innerWidth - 40, Math.max(40, avgX));

            avgLine.transition(t)
                .attr("x1", avgX)
                .attr("x2", avgX);

            avgLabel.transition(t)
                .attr("x", clampedLabelX)
                .text(`Avg: ${overallAvg.toFixed(2)}d`);

            // Draw ranked lollipops
            const rows = lollipopGroup.selectAll(".lolli-row")
                .data(byCounterparty, d => d.counterparty)
                .join(
                    enter => {
                        const row = enter.append("g")
                            .attr("class", "lolli-row")
                            .style("cursor", "pointer")
                            .attr("transform", d => `translate(0, ${yScale(d.counterparty) + yScale.bandwidth() / 2})`);

                        row.append("rect")
                            .attr("class", "lolli-hit")
                            .attr("x", 0)
                            .attr("y", -yScale.bandwidth() / 2)
                            .attr("width", innerWidth + 55)
                            .attr("height", yScale.bandwidth())
                            .attr("fill", "transparent");

                        row.append("line")
                            .attr("class", "lolli-stem")
                            .attr("x1", 0)
                            .attr("x2", 0)
                            .attr("y1", 0)
                            .attr("y2", 0)
                            .attr("stroke-width", 2.5);

                        row.append("circle")
                            .attr("class", "lolli-dot")
                            .attr("cx", 0)
                            .attr("cy", 0)
                            .attr("r", 6.5)
                            .attr("stroke", "#ffffff")
                            .attr("stroke-width", 1.5);

                        row.append("text")
                            .attr("class", "lolli-val")
                            .attr("x", 10)
                            .attr("y", 4)
                            .attr("font-size", "11.5px")
                            .attr("font-weight", "600")
                            .attr("fill", "#2a2a2a");

                        return row;
                    },
                    update => update,
                    exit => exit.remove()
                );

            rows.transition(t)
                .attr("transform", d => `translate(0, ${yScale(d.counterparty) + yScale.bandwidth() / 2})`);

            rows.select(".lolli-hit")
                .attr("y", -yScale.bandwidth() / 2)
                .attr("height", yScale.bandwidth());

            rows.select(".lolli-stem")
                .transition(t)
                .attr("x2", d => xScale(d.avgBedDays))
                .attr("stroke", d => (d.avgBedDays > overallAvg ? COLOR_ABOVE : COLOR_BELOW));

            rows.select(".lolli-dot")
                .transition(t)
                .attr("cx", d => xScale(d.avgBedDays))
                .attr("fill", d => (d.avgBedDays > overallAvg ? COLOR_ABOVE : COLOR_BELOW));

            rows.select(".lolli-val")
                .transition(t)
                .attr("x", d => xScale(d.avgBedDays) + 11)
                .text(d => `${d.avgBedDays.toFixed(2)}d`);

            // Hover interactivity
            rows
                .on("mouseenter", (event, d) => {
                    lollipopGroup.selectAll(".lolli-row")
                        .style("opacity", item => (item.counterparty === d.counterparty ? 1 : 0.25));

                    updateKPIs(d.cases, d.bedDays, `${truncateLabel(d.counterparty, 22)} • ${ageLabel}`);

                    const diff = d.avgBedDays - overallAvg;
                    const diffSign = diff >= 0 ? "+" : "";
                    const smallSampleNote = d.cases < 30
                        ? `<br><em style="color:#d97706;">Note: Small sample (n = ${d.cases})</em>`
                        : "";

                    tooltip
                        .style("opacity", 1)
                        .html(
                            `<strong>${d.counterparty}</strong><br>` +
                            `Avg Recovery: <strong>${d.avgBedDays.toFixed(2)} days</strong> (${diffSign}${diff.toFixed(2)}d vs avg)<br>` +
                            `Total Cases: ${d.cases.toLocaleString()}<br>` +
                            `Total Bed Days: ${d.bedDays.toLocaleString()}` +
                            smallSampleNote
                        );
                    moveTooltip(event);
                })
                .on("mousemove", moveTooltip)
                .on("mouseleave", () => {
                    lollipopGroup.selectAll(".lolli-row").style("opacity", 1);
                    tooltip.style("opacity", 0);
                    updateKPIs(overallCases, overallBedDays, defaultContext);
                });
        }

        updateChart();
    }
})();