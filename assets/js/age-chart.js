(() => {
    const agMargin = { top: 40, right: 24, bottom: 55, left: 68 };
    const agWidth = 560;
    const agHeight = 400;
    const agInnerWidth = agWidth - agMargin.left - agMargin.right;
    const agInnerHeight = agHeight - agMargin.top - agMargin.bottom;

    const donutSize = 240;
    const donutRadius = 82;
    const donutInnerRadius = 50;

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
        const sexColor = d3.scaleOrdinal()
            .domain(["Male", "Female"])
            .range(["#4e79a7", "#e15759"]);

        // 1. Vertical Bar Chart setup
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

        // 2. Gender Donut Chart setup
        const donutSvg = d3.select("#gender-donut-chart")
            .append("svg")
            .attr("viewBox", `0 0 ${donutSize} ${donutSize + 36}`);

        donutSvg.append("text")
            .attr("x", donutSize / 2)
            .attr("y", 18)
            .attr("text-anchor", "middle")
            .attr("fill", "#1a1a1a")
            .attr("font-size", "13.5px")
            .attr("font-weight", "700")
            .text("Gender Breakdown");

        const donutG = donutSvg.append("g")
            .attr("transform", `translate(${donutSize / 2},${donutSize / 2 + 12})`);

        const slicesGroup = donutG.append("g").attr("class", "ag-donut-slices");
        const donutCenterTotal = donutG.append("text")
            .attr("text-anchor", "middle")
            .attr("y", -2)
            .attr("font-size", "15px")
            .attr("font-weight", "700")
            .attr("fill", "#1a1a1a");
        donutG.append("text")
            .attr("text-anchor", "middle")
            .attr("y", 14)
            .attr("font-size", "10.5px")
            .attr("fill", "#6c757d")
            .text("Total Cases");

        const legendGroup = donutSvg.append("g")
            .attr("transform", `translate(${donutSize / 2 - 75},${donutSize + 14})`);

        const pie = d3.pie().value(d => d.total).sort(null);
        const arc = d3.arc().innerRadius(donutInnerRadius).outerRadius(donutRadius);

        function renderAll(subset, contextLabel) {
            const aggregated = Array.from(
                d3.rollup(subset, v => d3.sum(v, d => d.injuries), d => d.ageGroup),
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

            updateSidePanel(subset, contextLabel);
        }

        function updateSidePanel(subset, contextLabel) {
            const totalInjuries = d3.sum(subset, d => d.injuries);
            const totalBedDays = d3.sum(subset, d => d.bedDays);
            const avgBedDays = totalInjuries > 0 ? (totalBedDays / totalInjuries).toFixed(2) : "--";

            d3.select("#ag-avg-bed-days").text(avgBedDays === "--" ? "--" : `${avgBedDays} days`);
            d3.select("#ag-kpi-context").text(contextLabel);

            donutCenterTotal.text(totalInjuries.toLocaleString());

            const sexData = Array.from(
                d3.rollup(subset, v => d3.sum(v, d => d.injuries), d => d.sex),
                ([sex, total]) => ({
                    sex,
                    total,
                    share: totalInjuries > 0 ? (total / totalInjuries) * 100 : 0
                })
            ).filter(d => d.total > 0);

            slicesGroup.selectAll("path")
                .data(pie(sexData), d => d.data.sex)
                .join("path")
                .attr("d", arc)
                .attr("fill", d => sexColor(d.data.sex))
                .attr("stroke", "#ffffff")
                .attr("stroke-width", 2);

            legendGroup.selectAll(".ag-legend-item")
                .data(sexData, d => d.sex)
                .join("g")
                .attr("class", "ag-legend-item")
                .attr("transform", (d, i) => `translate(${i * 85}, 0)`)
                .each(function (d) {
                    const item = d3.select(this);
                    item.selectAll("*").remove();
                    item.append("rect")
                        .attr("width", 10)
                        .attr("height", 10)
                        .attr("rx", 2)
                        .attr("fill", sexColor(d.sex));
                    item.append("text")
                        .attr("x", 14)
                        .attr("y", 9)
                        .attr("font-size", "11px")
                        .attr("fill", "#333333")
                        .text(`${d.sex}: ${d.share.toFixed(0)}%`);
                });
        }

        renderAll(rawData, "All selected cohorts");
    }
})();