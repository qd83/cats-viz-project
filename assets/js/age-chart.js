(() => {
    const agMargin = { top: 40, right: 24, bottom: 55, left: 68 };
    const agWidth = 560;
    const agHeight = 400;
    const agInnerWidth = agWidth - agMargin.left - agMargin.right;
    const agInnerHeight = agHeight - agMargin.top - agMargin.bottom;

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
        initAgeChart(data);
    });

    function initAgeChart(rawData) {
        const svg = d3.select("#age-bar-chart")
            .append("svg")
            .attr("viewBox", `0 0 ${agWidth} ${agHeight}`);

        const g = svg.append("g")
            .attr("transform", `translate(${agMargin.left},${agMargin.top})`);

        g.append("text")
            .attr("class", "chart-title")
            .attr("x", agInnerWidth / 2)
            .attr("y", -16)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "15px")
            .attr("font-weight", "700")
            .text("Hospitalisations by Age Group (2011–2021)");

        const gridGroup = g.append("g").attr("class", "ag-grid");
        const xAxisGroup = g.append("g")
            .attr("class", "x-axis")
            .attr("transform", `translate(0,${agInnerHeight})`);
        const yAxisGroup = g.append("g").attr("class", "y-axis");
        const barsGroup = g.append("g").attr("class", "ag-bars");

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

        const aggregated = Array.from(
            d3.rollup(rawData, v => d3.sum(v, d => d.injuries), d => d.ageGroup),
            ([ageGroup, total]) => ({ ageGroup, total })
        ).sort((a, b) => AGE_ORDER.indexOf(a.ageGroup) - AGE_ORDER.indexOf(b.ageGroup));

        const xScale = d3.scaleBand()
            .domain(aggregated.map(d => d.ageGroup))
            .range([0, agInnerWidth])
            .padding(0.25);

        const yScale = d3.scaleLinear()
            .domain([0, d3.max(aggregated, d => d.total) || 1])
            .nice()
            .range([agInnerHeight, 0]);

        gridGroup
            .call(d3.axisLeft(yScale).ticks(6).tickSize(-agInnerWidth).tickFormat(""))
            .call(sel => sel.select(".domain").remove())
            .selectAll("line")
            .attr("stroke", "#e9ecef")
            .attr("stroke-dasharray", "3,3");

        xAxisGroup.call(d3.axisBottom(xScale));
        yAxisGroup.call(d3.axisLeft(yScale).ticks(6).tickFormat(d3.format(",")));

        barsGroup.selectAll(".ag-bar")
            .data(aggregated, d => d.ageGroup)
            .join("rect")
            .attr("class", "ag-bar")
            .attr("x", d => xScale(d.ageGroup))
            .attr("y", d => yScale(d.total))
            .attr("width", xScale.bandwidth())
            .attr("height", d => agInnerHeight - yScale(d.total))
            .attr("fill", "#4e79a7")
            .attr("rx", 3);
    }
})();