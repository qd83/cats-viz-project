d3.csv("../data/annual_ic_road_user.csv", d => {
    return {
        year: +d["Calendar year"],
        roadUser: d["Road user"],
        hospitalisations: +d["Hospitalisations"]
    };
}).then(data => {
    console.log(data);
    console.log(data.length);

    drawMultiLinesChart(data);
});

const drawMultiLinesChart = data => {
    const svg = d3.select("#multiple-line-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    const innerChart = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const groupedData = d3.groups(data, d => d.roadUser)
        .map(([key, values]) => [key, values.sort((a, b) => a.year - b.year)]);
    const categories = groupedData.map(d => d[0]);

    const minYear = d3.min(data, d => d.year);
    const maxYear = d3.max(data, d => d.year);

    const xScale = d3.scaleLinear()
        .domain([minYear, maxYear])
        .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.hospitalisations)])
        .nice()
        .range([innerHeight, 0]);

    const colorScale = d3.scaleOrdinal()
        .domain(categories)
        .range(["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd",
            "#8c564b", "#e377c2", "#17becf", "#bcbd22", "#393b79",
            "#e6550d", "#31a354"]);

    const bottomAxis = d3.axisBottom(xScale)
        .tickValues(d3.range(minYear, maxYear + 1))
        .tickFormat(d3.format("d"));

    innerChart.append("g")
        .attr("class", "x-axis")
        .attr("transform", `translate(0, ${innerHeight})`)
        .call(bottomAxis);

    innerChart.append("text")
        .attr("class", "axis-label x-axis-label")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + 45)
        .attr("text-anchor", "middle")
        .attr("fill", "#2a2a2a")
        .attr("font-size", "14px")
        .attr("font-weight", "600")
        .text("Calendar Year");

    const leftAxis = d3.axisLeft(yScale)
        .tickFormat(d3.format(","));

    innerChart.append("g")
        .attr("class", "y-axis")
        .call(leftAxis);

    innerChart.append("text")
        .attr("class", "axis-label y-axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerHeight / 2)
        .attr("y", -45)
        .attr("text-anchor", "middle")
        .attr("fill", "#2a2a2a")
        .attr("font-size", "14px")
        .attr("font-weight", "600")
        .text("Number of Hospitalisations");

    innerChart.append("text")
        .attr("class", "chart-title")
        .attr("x", innerWidth / 2)
        .attr("y", -20)
        .attr("text-anchor", "middle")
        .attr("fill", "#1a1a1a")
        .attr("font-size", "16px")
        .attr("font-weight", "700")
        .text("Annual Hospitalisations by Road User Category (2011–2021)");

    const gridGroup = innerChart.append("g").attr("class", "grid");
    const renderGrid = scale => {
        gridGroup
            .call(
                d3.axisLeft(scale)
                    .tickSize(-innerWidth)
                    .tickFormat(""))
            .call(g => g
                .select(".domain")
                .remove())
            .selectAll(".tick line") // class tick, tag <line>
            .attr("stroke", "#e9ecef")
            .attr("stroke-dasharray", "3,3");
    };
    renderGrid(yScale);

    const tooltip = d3.select("body")
        .selectAll(".chart-tooltip")
        .data([null])
        .join("div")
        .attr("class", "chart-tooltip");

    const updateTooltipPosition = event => {
        tooltip
            .style("left", `${event.pageX + 12}px`)  // 12px to the right of cursor
            .style("top", `${event.pageY - 24}px`);  // 24px above cursor
    };

    const setHighlight = (targetGroupNode, isHovered) => {
        innerChart.selectAll(".category-group")
            .style("opacity", isHovered ? 0.15 : 1);
        innerChart.selectAll(".line")
            .attr("stroke-width", 2.2);
        if (isHovered && targetGroupNode) {
            d3.select(targetGroupNode)
                .style("opacity", 1);
            d3.select(targetGroupNode)
                .select(".line")
                .attr("stroke-width", 3.8);
        }
    };

    const handleLineEnter = (event, d) => {
        tooltip
            .style("opacity", 1)
            .html(`<strong>${d[0]}</strong>`);

        updateTooltipPosition(event);

        setHighlight(event.currentTarget.parentNode, true);
    };

    const handleCircleEnter = (event, d) => {
        tooltip.style("opacity", 1)
            .html(`<strong>${d.roadUser}</strong><br>Year: ${d.year}<br>Hospitalisations: ${d.hospitalisations.toLocaleString()}`);
        updateTooltipPosition(event);

        d3.select(event.currentTarget)
            .attr("r", 5.5);

        setHighlight(event.currentTarget.parentNode, true);
    };

    const handleMouseLeave = event => {
        tooltip.style("opacity", 0);
        if (event.currentTarget.classList.contains("data-circle")) {
            d3.select(event.currentTarget)
                .attr("r", 3);
        }
        setHighlight(null, false);
    };

    const lineGen = d3.line()
        .x(d => xScale(d.year))
        .y(d => yScale(d.hospitalisations));

    const categoryGroups = innerChart.selectAll(".category-group")
        .data(groupedData)
        .join("g")
        .attr("class", "category-group");


    categoryGroups.append("path")
        .attr("class", "line")
        .attr("d", d => lineGen(d[1]))               // d[1] is the array of 11 yearly points
        .attr("fill", "none")
        .attr("stroke", d => colorScale(d[0]))        // d[0] is the category name (e.g., "Car driver")
        .attr("stroke-width", 2.2)
        .on("mouseenter", handleLineEnter)
        .on("mousemove", updateTooltipPosition)
        .on("mouseleave", handleMouseLeave);


    categoryGroups.selectAll(".data-circle")
        .data(d => d[1])                              // Sub-bind: loop through the 11 points of this category
        .join("circle")
        .attr("class", "data-circle")
        .attr("cx", d => xScale(d.year))
        .attr("cy", d => yScale(d.hospitalisations))
        .attr("r", 3)
        .attr("fill", d => colorScale(d.roadUser))
        .attr("stroke", "#ffffff")
        .attr("stroke-width", 1)
        .on("mouseenter", handleCircleEnter)
        .on("mousemove", updateTooltipPosition)
        .on("mouseleave", handleMouseLeave);
}