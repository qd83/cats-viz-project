const svg = d3.select("#line-chart")
.append("svg")
.attr("viewBox", `0 0 ${width} ${height}`);

const innerChart = svg
.append("g")
.attr("transform", `translate(${margin.left},${margin.top})`);