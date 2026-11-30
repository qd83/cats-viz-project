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
d3.csv("../data/annual_ic_road_user.csv", d => {
    return {
        year: +d["Calendar year"],
        roadUser: d["Road user"],
        hospitalisations: +d["Hospitalisations"]
    };
}).then(data => {
    console.log(data);
    console.log(data.length);

    drawDivergingChart(data);
});

const drawDivergingChart = data => {
    const svg = d3.select("#diverging-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

    const innerChart = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const allYears = Array.from(new Set(data.map(d => d.year))).sort((a, b) => a - b);

    let startYear = 2019; // default 2019
    let endYear = 2020;   // default 2020

    const startSelect = d3.select("#diverging-start-year");
    const endSelect = d3.select("#diverging-end-year");

    // populate startYear dropdown, except last year to guarantee startYear < endYear)
    const startYearOptions = allYears.slice(0, allYears.length - 1);
    startSelect.selectAll("option")
        .data(startYearOptions)
        .join("option")
        .attr("value", d => d)
        .text(d => d)
        .property("selected", d => d === startYear);

    // populate endYear dropdown based on currently chosen startYear
    const updateEndYearOptions = () => {
        const validEndYears = allYears.filter(y => y > startYear);

        // if current endYear is invalid somehow, update it to the max available year
        if (!validEndYears.includes(endYear)) {
            endYear = validEndYears[validEndYears.length - 1];
        }

        endSelect.selectAll("option")
            .data(validEndYears)
            .join("option")
            .attr("value", d => d)
            .text(d => d);

        endSelect.property("value", endYear);
    };

    updateEndYearOptions();

    // computing data for selected period of time
    const categories = Array.from(new Set(data.map(d => d.roadUser)));

    const computeDiffData = (startYear, endYear) => {
        const startMap = new Map(data.filter(d => d.year === startYear).map(d => [d.roadUser, d.hospitalisations]));
        const endMap = new Map(data.filter(d => d.year === endYear).map(d => [d.roadUser, d.hospitalisations]));

        const diffData = categories.map(category => {
            const valueStart = startMap.get(category) || 0;
            const valueEnd = endMap.get(category) || 0;
            const diff = valueEnd - valueStart;
            const percentDiff = valueStart > 0 ? (diff / valueStart) * 100 : 0;
            return {
                roadUser: category,
                valueStart,
                valueEnd,
                diff,
                percentDiff
            };
        });

        // sort descending by net difference: largest increase at top, largest decrease at bottom
        diffData.sort((a, b) => b.diff - a.diff);
        return diffData;
    };

    const colorScale = diff => (diff >= 0 ? "#e11d48" : "#0d9488");

    // gridlines, axes, titles 
    const gridGroup = innerChart.append("g").attr("class", "grid");

    const bottomAxisGroup = innerChart.append("g")
        .attr("class", "x-axis")
        .attr("transform", `translate(0, ${innerHeight})`);

    innerChart.append("text")
        .attr("class", "axis-label x-axis-label")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + 45)
        .attr("text-anchor", "middle")
        .attr("fill", "#2a2a2a")
        .attr("font-size", "14px")
        .attr("font-weight", "600")
        .text("Net Change in Hospitalisations (Cases)");

    const zeroLine = innerChart.append("line")
        .attr("class", "zero-line")
        .attr("y1", 0)
        .attr("y2", innerHeight)
        .attr("stroke", "#2a2a2a")
        .attr("stroke-width", 1.8);

    const zeroLineLabel = innerChart.append("text")
        .attr("class", "zero-line-label")
        .attr("y", -8)
        .attr("text-anchor", "middle")
        .attr("fill", "#4b5563")
        .attr("font-size", "11px")
        .attr("font-weight", "600")
        .text("0 (No Change)");

    const chartTitle = innerChart.append("text")
        .attr("class", "chart-title")
        .attr("x", innerWidth / 2)
        .attr("y", -24)
        .attr("text-anchor", "middle")
        .attr("fill", "#1a1a1a")
        .attr("font-size", "16px")
        .attr("font-weight", "700");

    // 6. Tooltip (No dimming on other bars)
    const tooltip = d3.select("body")
        .selectAll(".chart-tooltip")
        .data([null])
        .join("div")
        .attr("class", "chart-tooltip");

    const updateTooltipPosition = event => tooltip
        .style("left", `${event.pageX + 12}px`)
        .style("top", `${event.pageY - 28}px`);

    const handleBarEnter = (event, d) => {
        const sign = d.diff >= 0 ? "+" : "";
        const pctSign = d.percentDiff >= 0 ? "+" : "";
        const statusColor = d.diff >= 0 ? "#f87171" : "#34d399";
        const statusText = d.diff >= 0 ? "Increase in Hospitalisations" : "Decrease in Hospitalisations";
        const pctText = d.valueStart > 0 ? ` (${pctSign}${d.percentDiff.toFixed(1)}%)` : "";

        tooltip.style("opacity", 1).html(`
            <strong>${d.roadUser}</strong><br>
            <span style="color: ${statusColor}; font-weight: 600;">${sign}${d.diff.toLocaleString()} cases${pctText}</span><br>
            <span style="color: #9ca3af; font-size: 11px;">${statusText}</span><br>
            ${startYear}: ${d.valueStart.toLocaleString()} cases<br>
            ${endYear}: ${d.valueEnd.toLocaleString()} cases
        `);
        updateTooltipPosition(event);
    };

    const handleBarLeave = () => {
        tooltip.style("opacity", 0);
    };

    const barsContainer = innerChart.append("g").attr("class", "bars-container");

    const renderChart = () => {
        const diffData = computeDiffData(startYear, endYear);

        // Symmetric X scale around 0
        const maxDiff = d3.max(diffData, d => Math.abs(d.diff)) || 1000;
        const xLimit = Math.max(500, Math.ceil((maxDiff + 100) / 500) * 500);

        const xScale = d3.scaleLinear()
            .domain([-xLimit, xLimit])
            .range([0, innerWidth]);

        const yScale = d3.scaleBand()
            .domain(diffData.map(d => d.roadUser))
            .range([0, innerHeight])
            .padding(0.25);

        const zeroX = xScale(0);
        const duration = 650;

        // update title base on selected years
        const yearSpan = endYear - startYear;
        const spanText = yearSpan === 1 ? "1-Year" : `${yearSpan}-Year`;
        chartTitle.text(`${spanText} Net Change in Road User Hospitalisations (${startYear} vs ${endYear})`);

        // update zero line
        zeroLine.transition().duration(duration).attr("x1", zeroX).attr("x2", zeroX);
        zeroLineLabel.transition().duration(duration).attr("x", zeroX);

        // update gridlines
        gridGroup
            .transition()
            .duration(duration)
            .call(
                d3.axisBottom(xScale)
                    .ticks(8)
                    .tickSize(innerHeight)
                    .tickFormat("")
            )
            .call(g => g.select(".domain").remove())
            .selectAll(".tick line")
            .attr("stroke", "#e9ecef")
            .attr("stroke-dasharray", "3,3");

        // update bottom axis
        bottomAxisGroup
            .transition()
            .duration(duration)
            .call(
                d3.axisBottom(xScale)
                    .ticks(8)
                    .tickFormat(d => (d > 0 ? `+${d3.format(",")(d)}` : d3.format(",")(d)))
            );

        // data Join on bar-group
        barsContainer.selectAll(".bar-group")
            .data(diffData, d => d.roadUser)
            .join(
                enter => {
                    const g = enter.append("g").attr("class", "bar-group");

                    g.append("rect")
                        .attr("class", "diverging-bar")
                        .attr("y", d => yScale(d.roadUser))
                        .attr("height", yScale.bandwidth())
                        .attr("rx", 3)
                        .attr("fill", d => colorScale(d.diff))
                        .attr("x", zeroX)
                        .attr("width", 0)
                        .style("cursor", "pointer")
                        .on("mouseenter", handleBarEnter)
                        .on("mousemove", updateTooltipPosition)
                        .on("mouseleave", handleBarLeave)
                        .transition()
                        .duration(duration)
                        .ease(d3.easeCubicOut)
                        .attr("x", d => (d.diff >= 0 ? zeroX : xScale(d.diff)))
                        .attr("width", d => Math.abs(xScale(d.diff) - zeroX));

                    g.append("text")
                        .attr("class", "category-label")
                        .attr("y", d => yScale(d.roadUser) + yScale.bandwidth() / 2 + 4)
                        .attr("font-size", "11.5px")
                        .attr("font-weight", "500")
                        .attr("fill", "#1f2937")
                        .attr("text-anchor", d => (d.diff >= 0 ? "end" : "start"))
                        .attr("x", d => (d.diff >= 0 ? zeroX - 8 : zeroX + 8))
                        .text(d => d.roadUser)
                        .style("cursor", "pointer")
                        .on("mouseenter", handleBarEnter)
                        .on("mousemove", updateTooltipPosition)
                        .on("mouseleave", handleBarLeave);

                    g.append("text")
                        .attr("class", "count-label")
                        .attr("y", d => yScale(d.roadUser) + yScale.bandwidth() / 2 + 3.5)
                        .attr("fill", d => (d.diff >= 0 ? "#9f1239" : "#115e59"))
                        .attr("font-size", "11px")
                        .attr("font-weight", "600")
                        .attr("text-anchor", d => (d.diff >= 0 ? "start" : "end"))
                        .attr("x", zeroX)
                        .attr("opacity", 0)
                        .text(d => (d.diff >= 0 ? `+${d.diff.toLocaleString()}` : d.diff.toLocaleString()))
                        .transition()
                        .delay(200)
                        .duration(duration - 200)
                        .attr("x", d => (d.diff >= 0 ? xScale(d.diff) + 6 : xScale(d.diff) - 6))
                        .attr("opacity", 1);

                    return g;
                },
                update => {
                    update.select(".diverging-bar")
                        .transition()
                        .duration(duration)
                        .ease(d3.easeCubicOut)
                        .attr("y", d => yScale(d.roadUser))
                        .attr("height", yScale.bandwidth())
                        .attr("fill", d => colorScale(d.diff))
                        .attr("x", d => (d.diff >= 0 ? zeroX : xScale(d.diff)))
                        .attr("width", d => Math.abs(xScale(d.diff) - zeroX));

                    update.select(".category-label")
                        .transition()
                        .duration(duration)
                        .attr("y", d => yScale(d.roadUser) + yScale.bandwidth() / 2 + 4)
                        .attr("text-anchor", d => (d.diff >= 0 ? "end" : "start"))
                        .attr("x", d => (d.diff >= 0 ? zeroX - 8 : zeroX + 8));

                    update.select(".count-label")
                        .text(d => (d.diff >= 0 ? `+${d.diff.toLocaleString()}` : d.diff.toLocaleString()))
                        .transition()
                        .duration(duration)
                        .attr("y", d => yScale(d.roadUser) + yScale.bandwidth() / 2 + 3.5)
                        .attr("fill", d => (d.diff >= 0 ? "#9f1239" : "#115e59"))
                        .attr("text-anchor", d => (d.diff >= 0 ? "start" : "end"))
                        .attr("x", d => (d.diff >= 0 ? xScale(d.diff) + 6 : xScale(d.diff) - 6))
                        .attr("opacity", 1);

                    return update;
                },
                exit => exit.remove()
            );
    };

    startSelect.on("change", function () {
        startYear = +this.value;
        updateEndYearOptions();
        renderChart();
    });

    endSelect.on("change", function () {
        endYear = +this.value;
        renderChart();
    });
    renderChart();
};