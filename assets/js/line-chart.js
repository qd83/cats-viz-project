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

    drawMultiLinesChart(data);
});

const drawMultiLinesChart = data => {
    const svg = d3.select("#multiple-line-chart")
        .append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`);

        // clipped box - need for zooming
        svg.append("defs")
        .append("clipPath")
        .attr("id", "chart-clip")
        .append("rect")
        .attr("width", innerWidth)
        .attr("height", innerHeight);

    const innerChart = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // chartBody go to the clipped box
    const chartBody = innerChart.append("g")
        .attr("class", "chart-body")
        .attr("clip-path", "url(#chart-clip)");

    const groupedData = d3.groups(data, d => d.roadUser)
        .map(([key, values]) => [key, values.sort((a, b) => a.year - b.year)]);
    const categories = groupedData.map(d => d[0]);
    // d[0] is the category name (e.g., "Car driver")
    // d[1] is the array of 11 yearly points


    // control category filtering with Set
    const defaultCategories = ["Car driver", "Motorcyclist", "Pedal cyclist"];
    const selectedCategories = new Set(defaultCategories);

    const minYear = d3.min(data, d => d.year);
    const maxYear = d3.max(data, d => d.year);

    const xScale = d3.scaleLinear()
        .domain([minYear, maxYear])
        .range([0, innerWidth]);

    const yScale = d3.scaleLinear()
        .domain([0, d3.max(data, d => d.hospitalisations)])
        .nice()
        .range([innerHeight, 0]);

    let currentYScale = yScale;

    const colorScale = d3.scaleOrdinal()
        .domain(categories)
        .range(["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd",
            "#8c564b", "#e377c2", "#17becf", "#bcbd22", "#393b79",
            "#e6550d", "#31a354"]);

    // const gridGroup = innerChart.append("g").attr("class", "grid");
    const gridGroup = chartBody.append("g").attr("class", "grid");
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

    const bottomAxis = d3.axisBottom(xScale)
        .tickValues(d3.range(minYear, maxYear + 1))
        .tickFormat(year => (year === 2012 || year === 2017 ? `${year}*` : d3.format("d")(year)));

    const xAxisGroup = innerChart.append("g")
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

    // innerChart.append("g")
    //     .attr("class", "y-axis")
    //     .call(leftAxis);

    // allow zoom to call yAxis element
    const yAxisGroup = innerChart.append("g")
        .attr("class", "y-axis")
        .call(leftAxis);

    innerChart.append("text")
        .attr("class", "axis-label y-axis-label")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerHeight / 2)
        .attr("y", -52)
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



    // adding tooltip for lines and data points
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

    // vertical dashed marker lines for series breaks (2012 VIC & 2017 NSW)
    const breakYears = [2012, 2017];
    const breakNotes = {
        2012: "<strong>* 2012 Series Break (Victoria):</strong><br>Administrative changes in Victorian hospital admission criteria created a series break in consistency.",
        2017: "<strong>* 2017 Series Break (New South Wales):</strong><br>Administrative changes in NSW hospital admission criteria created a series break in consistency."
    };

    const breakLinesGroup = chartBody.append("g").attr("class", "series-break-lines");
    breakYears.forEach(year => {
        const g = breakLinesGroup.append("g")
            .attr("class", "break-line-group")
            .style("cursor", "pointer")
            .on("mouseenter", event => {
                tooltip.style("opacity", 1).html(breakNotes[year]);
                updateTooltipPosition(event);
            })
            .on("mousemove", updateTooltipPosition)
            .on("mouseleave", () => {
                tooltip.style("opacity", 0);
            });

        // Visible dashed line
        g.append("line")
            .attr("class", "break-line")
            .attr("x1", xScale(year))
            .attr("x2", xScale(year))
            .attr("y1", 0)
            .attr("y2", innerHeight)
            .attr("stroke", "#676767")
            .attr("stroke-dasharray", "3,3")

        // wider hit box (14px) for easy hover
        g.append("line")
            .attr("class", "break-line-hitarea")
            .attr("x1", xScale(year))
            .attr("x2", xScale(year))
            .attr("y1", 0)
            .attr("y2", innerHeight)
            .attr("stroke", "transparent")
            .attr("stroke-width", 14);
    });

    // hover tooltip for 2012* and 2017* ticks
    xAxisGroup.selectAll(".tick")
        .filter(d => breakYears.includes(d))
        .style("cursor", "pointer")
        .on("mouseenter", (event, d) => {
            tooltip.style("opacity", 1).html(breakNotes[d]);
            updateTooltipPosition(event);
        })
        .on("mousemove", updateTooltipPosition)
        .on("mouseleave", () => {
            tooltip.style("opacity", 0);
        });

    const setHighlight = (targetGroupNode, isHovered) => {
        innerChart.selectAll(".category-group")
            .style("opacity", isHovered ? 0.15 : 1);
        innerChart.selectAll(".line")
            .attr("stroke-width", 2.2);
        if (isHovered && targetGroupNode) {
            d3.select(targetGroupNode)
                .style("opacity", 1);
            d3.select(targetGroupNode)
                .selectAll(".line")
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
            .html(`<strong>${d.roadUser}</strong>
                <br>Year: ${d.year}
                <br>Hospitalisations: ${d.hospitalisations.toLocaleString()}`);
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

    // drawing lines
    const lineGenerator = d3.line()
        .x(d => xScale(d.year))
        // .y(d => yScale(d.hospitalisations));
        .y(d => currentYScale(d.hospitalisations));



    function renderLinesAndCircles() {
        const visibleData = groupedData.filter(d => selectedCategories.has(d[0]));

        // innerChart.selectAll(".category-group")
        chartBody.selectAll(".category-group")
        .data(visibleData, d => d[0])
        .join(
            enter => {
                const g = enter.append("g").attr("class", "category-group");

                g.append("path")
                    .attr("class", "line")
                    .attr("d", d => lineGenerator(d[1]))               // d[1] is the array of 11 yearly points
                    .attr("fill", "none")
                    .attr("stroke", d => colorScale(d[0]))        // d[0] is the category name (e.g., "Car driver")
                    .attr("stroke-width", 2.2)
                    // tooltip goes here
                    .on("mouseenter", handleLineEnter)
                    .on("mousemove", updateTooltipPosition)
                    .on("mouseleave", handleMouseLeave)
                    // animating lines
                    .each(function() {
                        const length = this.getTotalLength(); 
                        d3.select(this)
                        .attr("stroke-dasharray", `${length} ${length}`)
                        .attr("stroke-dashoffset", length) // hidden at start
                        .transition()
                        .duration(600) 
                        .ease(d3.easeCubicOut) 
                        .attr("stroke-dashoffset", 0) // fully drawn
                        .on("end", function() {
                            d3.select(this) // clean up for other interactions use
                            .attr("stroke-dasharray", null)
                            .attr("stroke-dashoffset", null);
                        });
                    });


                g.selectAll(".data-circle")
                    .data(d => d[1])                              // sub-bind loop through the 11 points of this category
                    .join("circle")
                    .attr("class", "data-circle")
                    .attr("cx", d => xScale(d.year))
                    .attr("cy", d => currentYScale(d.hospitalisations))
                    // .attr("cy", d => yScale(d.hospitalisations))
                    // .attr("r", 3)
                    .attr("fill", d => colorScale(d.roadUser))
                    .attr("stroke", "#ffffff")
                    .attr("stroke-width", 1)
                    // tooltip goes there
                    .on("mouseenter", handleCircleEnter)
                    .on("mousemove", updateTooltipPosition)
                    .on("mouseleave", handleMouseLeave)
                    // animating points
                    .attr("r", 0) // hidden at start
                    .transition()
                    .delay((d, i) => i * 40 + 160) // stagger: 2011, 2012, 2013...
                    .duration(300)
                    .ease(d3.easeBackOut.overshoot(1.7)) 
                    .attr("r", 3); // Final size
                return g;
            },

            update => {
                // keep line & circles in sync
                update.select(".line").attr("d", d => lineGenerator(d[1]));
                update.selectAll(".data-circle")
                    .attr("cx", d => xScale(d.year))
                    .attr("cy", d => currentYScale(d.hospitalisations));
                return update;
            },

            exit => {
                exit.selectAll(".data-circle")
                    .transition()
                    .delay((d, i) => (10 - i) * 20 + 80) // removing data points backwards
                    .duration(150)
                    .attr("r", 0);

                exit.select(".line")
                    .each(function() {
                        const length = this.getTotalLength();
                        if (length > 0) {
                            d3.select(this)
                            .attr("stroke-dasharray", `${length} ${length}`)
                            .transition()
                            .duration(380)
                            .ease(d3.easeCubicIn) // Starts gentle, speeds up as it vanishes
                            .attr("stroke-dashoffset", length); // Pulls line backward until invisible!
                        }
                    });

                return exit.transition().delay(400).remove();
            } 
        );
    }
    renderLinesAndCircles();

    // dropdown with Checkboxes for Road User Selection
    const checkboxList = d3.select("#road-user-checkboxes").html("");
    const updateDropdownText = () => {
        const count = selectedCategories.size;
        d3.select("#dropdown-selected-text").text(
            count === categories.length ? `All Road Users (${count})` :
                count === 0 ? "No Road Users (0)" : `Road Users (${count}/${categories.length})`
        );
    };

    categories.forEach(category => {
        const isChecked = selectedCategories.has(category);
        const item = checkboxList.append("label").attr("class", "checkbox-item");
        item.append("input").attr("type", "checkbox").attr("value", category).property("checked", isChecked)
            .on("change", function () {
                this.checked ? selectedCategories.add(category) : selectedCategories.delete(category);
                updateDropdownText();
                renderLinesAndCircles();
            });
        item.append("span").attr("class", "color-swatch").style("background-color", colorScale(category));
        item.append("span").attr("class", "category-name").text(category);
    });
    updateDropdownText(); // update to 3/12 road users

    const toggleAll = select => {
        categories.forEach(c => select ? selectedCategories.add(c) : selectedCategories.delete(c));
        checkboxList.selectAll("input[type='checkbox']").property("checked", select);
        updateDropdownText();
        renderLinesAndCircles();
    };
    d3.select("#select-all-button").on("click", () => toggleAll(true));
    d3.select("#deselect-all-button").on("click", () => toggleAll(false));

    // dropdown toggle & outside-click handling
    const dropdown = d3.select("#road-user-dropdown");
    const toggleButton = d3.select("#dropdown-toggle-button");
    toggleButton.on("click", event => {
        event.stopPropagation();
        const isOpen = dropdown.classed("open");
        dropdown.classed("open", !isOpen);
        toggleButton.attr("aria-expanded", !isOpen);
    });
    d3.select("#dropdown-menu").on("click", event => event.stopPropagation());
    document.addEventListener("click", () => {
        dropdown.classed("open", false);
        toggleButton.attr("aria-expanded", "false");
    });

    const zoom = d3.zoom()
        .scaleExtent([1, 25]) 
        .translateExtent([[0, 0], [innerWidth, innerHeight]]) // prevent panning into outer space
        .extent([[0, 0], [innerWidth, innerHeight]])
        .filter(event => {
            if (event.type === "wheel" || event.type === "mousedown") {
                if (event.button && event.button !== 0) return false;
                const [mx, my] = d3.pointer(event, innerChart.node());
                return mx >= 0 && mx <= innerWidth && my >= 0 && my <= innerHeight;
            }
            return true;
        }).on("zoom", event => {
            // when zoom, do the following
            // recalculate the active scale
            currentYScale = event.transform.rescaleY(yScale);

            // redraw the Y-axis numbers
            yAxisGroup.call(leftAxis.scale(currentYScale));

            // redraw horizontal dashed grid lines
            renderGrid(currentYScale);

            // update lines 
            chartBody.selectAll(".line").attr("d", d => lineGenerator(d[1]));

            // update dots
            chartBody.selectAll(".data-circle").attr("cy", d => currentYScale(d.hospitalisations));
    });
    svg.call(zoom).on("dblclick.zoom", null);

    const maxDomainY = d3.max(data, d => d.hospitalisations);

    const zoomToY = (targetMax, duration = 650) => {
        const k = maxDomainY / targetMax;           // Scale factor (e.g., 14000 / 2000 = 7x)
        const ty = innerHeight * (1 - k);          // Y-offset to keep bottom anchored at 0
    
        svg.transition()
            .duration(duration)
            .ease(d3.easeCubicOut)
            .call(zoom.transform, d3.zoomIdentity.translate(0, ty).scale(k));
    };

    d3.select("#button-zoom-in").on("click", () => {
        svg.transition().duration(300).call(zoom.scaleBy, 1.3);
    });
    d3.select("#button-zoom-out").on("click", () => {
        svg.transition().duration(300).call(zoom.scaleBy, 0.7);
    });

    d3.select("#button-zoom-reset").on("click", () => {
        svg.transition().duration(650).call(zoom.transform, d3.zoomIdentity);
    });

    d3.select("#button-zoom-1k").on("click", () => zoomToY(1000));


    // const categoryGroups = innerChart.selectAll(".category-group")
    //     .data(groupedData)
    //     .join("g")
    //     .attr("class", "category-group");


    // categoryGroups.append("path")
    //     .attr("class", "line")
    //     .attr("d", d => lineGen(d[1]))               // d[1] is the array of 11 yearly points
    //     .attr("fill", "none")
    //     .attr("stroke", d => colorScale(d[0]))        // d[0] is the category name (e.g., "Car driver")
    //     .attr("stroke-width", 2.2)
    //     // tooltip goes here
    //     .on("mouseenter", handleLineEnter)
    //     .on("mousemove", updateTooltipPosition)
    //     .on("mouseleave", handleMouseLeave);


    // categoryGroups.selectAll(".data-circle")
    //     .data(d => d[1])                              // Sub-bind: loop through the 11 points of this category
    //     .join("circle")
    //     .attr("class", "data-circle")
    //     .attr("cx", d => xScale(d.year))
    //     .attr("cy", d => yScale(d.hospitalisations))
    //     .attr("r", 3)
    //     .attr("fill", d => colorScale(d.roadUser))
    //     .attr("stroke", "#ffffff")
    //     .attr("stroke-width", 1)
    //     // tooltip goes there
    //     .on("mouseenter", handleCircleEnter)
    //     .on("mousemove", updateTooltipPosition)
    //     .on("mouseleave", handleMouseLeave);
}