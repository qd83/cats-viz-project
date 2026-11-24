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

    


}