(() => {
    // Wider left margin to fit long counterparty labels
    const cpMargin = { top: 45, right: 95, bottom: 50, left: 225 };
    const cpWidth = 860;
    const cpHeight = 460;
    const cpInnerWidth = cpWidth - cpMargin.left - cpMargin.right;
    const cpInnerHeight = cpHeight - cpMargin.top - cpMargin.bottom;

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
        const svg = d3.select("#counterparty-bar-chart")
            .append("svg")
            .attr("viewBox", `0 0 ${cpWidth} ${cpHeight}`);

        const g = svg.append("g")
            .attr("transform", `translate(${cpMargin.left},${cpMargin.top})`);

        g.append("text")
            .attr("class", "chart-title")
            .attr("x", cpInnerWidth / 2)
            .attr("y", -18)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "16px")
            .attr("font-weight", "700")
            .text("Hospitalisations by Crash Counterparty (2011–2021)");

        const gridGroup = g.append("g").attr("class", "cp-grid");
        const xAxisGroup = g.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${cpInnerHeight})`);
        const yAxisGroup = g.append("g").attr("class", "y-axis");
        const barsGroup = g.append("g").attr("class", "cp-bars");

        g.append("text")
            .attr("class", "axis-label")
            .attr("x", cpInnerWidth / 2)
            .attr("y", cpInnerHeight + 42)
            .attr("text-anchor", "middle")
            .attr("fill", "#2a2a2a")
            .attr("font-size", "13px")
            .attr("font-weight", "600")
            .text("Number of Hospitalisations");

        // Aggregate total injuries per counterparty and sort descending
        const aggregated = Array.from(
            d3.rollup(rawData, v => d3.sum(v, d => d.injuries), d => d.counterparty),
            ([counterparty, total]) => ({ counterparty, total })
        ).sort((a, b) => d3.descending(a.total, b.total));

        const xScale = d3.scaleLinear()
            .domain([0, d3.max(aggregated, d => d.total) || 1])
            .nice()
            .range([0, cpInnerWidth]);

        const yScale = d3.scaleBand()
            .domain(aggregated.map(d => d.counterparty))
            .range([0, cpInnerHeight])
            .padding(0.25);

        gridGroup
            .call(d3.axisBottom(xScale).tickSize(cpInnerHeight).tickFormat(""))
            .call(sel => sel.select(".domain").remove())
            .selectAll("line")
            .attr("stroke", "#e9ecef")
            .attr("stroke-dasharray", "3,3");

        xAxisGroup.call(d3.axisBottom(xScale).ticks(6).tickFormat(d3.format(",")));
        yAxisGroup.call(d3.axisLeft(yScale));

        barsGroup.selectAll(".cp-bar")
            .data(aggregated, d => d.counterparty)
            .join("rect")
            .attr("class", "cp-bar")
            .attr("x", 0)
            .attr("y", d => yScale(d.counterparty))
            .attr("width", d => xScale(d.total))
            .attr("height", yScale.bandwidth())
            .attr("fill", "#1f77b4")
            .attr("rx", 3);
    }
})();
