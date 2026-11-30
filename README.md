# Australian Road Trauma Hospitalisations Dashboard (2011–2021)

An interactive, story-driven data visualisation dashboard exploring over **410,000 hospitalised road injuries** across Australia between 2011 and 2021, built by the **Cats Viz Team** for **COS30045 Data Visualisation** (Swinburne University of Technology).

---

## GenAI Declaration 

Generative AI: ChatGPT GPT-6, Gemini 3.8 Flash were used as a supporting tool during the design and development of this data visualization website. Its use was limited to the following purposes:

- **Layout and visualization design:** ChatGPT was consulted to suggest potential layouts and chart arrangements to communicate the original data story
- **Technical guidance:** Gemini was used to provide basic chart-building examples and coding guidance which served as learning references then the authors  developed and revised the visualization code.

The original storytelling, final design decisions, coding, and implementation were undertaken by the authors. Generative AI was used to support the creative and technical development process rather than replace independent thinking or original work.

## Project Overview

While road fatalities frequently dominate public headlines, non-fatal hospitalised injuries represent a massive and often overlooked public health burden. This dashboard pairs a single-page **2×2 interactive analytical grid** (`index.html`) with **dedicated deep-dive story pages** (`story.html`) to answer four core questions:

1. **Q1 — Long-Term Trajectory (Multi-Line Chart):** How have annual hospitalisations evolved across 12 road user categories from 2011 to 2021?
2. **Q2 — Net Period Shift (Diverging Bar Chart):** Which road user groups experienced the sharpest net increases or decreases between any two chosen years (defaulting to the 2019–2020 pandemic shift)?
3. **Q3 — Crash Counterparty Mix (Proportional Treemap):** What crash counterparties drive hospitalisations for each road user group?
4. **Q4 — Demographic Risk & Severity (Stacked Bar Chart + Live KPIs):** How do hospitalisation volume and injury severity (*Average Bed Days*) vary across age cohorts and gender?

---

## Key Findings

* **2019–2020 Pandemic Divergence:** While lockdowns reduced car driver hospitalisations by **1,265 cases (-9.4%)**, pedal cyclist hospitalisations surged by **+1,030 cases (+14.1%)** to 8,332 cases in 2020.
* **Single-Vehicle Falls Dominate Vulnerable Road Users:** **44.3%** of pedal cyclist hospitalisations (33,419 cases) and **41.1%** of motorcyclist hospitalisations (37,932 cases) stem from non-collision / single-vehicle falls rather than motor vehicle collisions.
* **Car Driver Collisions & Fixed Hazards:** Car drivers record the highest overall volume (**135,063 cases**), driven by collisions with other cars/vans (**54.6%**) and fixed roadside objects such as trees or poles (**24.2%**).
* **Volume vs. Severity Across Age Cohorts:** Hospitalisations peak in the **40–64** age group, whereas injury severity (*Average Bed Days*) peaks in the **75+** cohort (rising to **7.18 days** for cyclists, **8.56 days** for car drivers, and **11.91 days** for motorcyclists).

---

## Interactive Features

* **Story-First Defaults:** Q2 defaults to `2019 vs 2020` and Q3 defaults to `Pedal cyclist` so core insights are visible immediately on page load without manual filtering.
* **Dedicated Deep-Dive Stories (`story.html`):** Clicking *Pedal Cyclist*, *Car Driver*, or *Motorcyclist* in the header opens an editorial view featuring key statistics, data insights, warnings for road planners, and recommended user actions.
* **Auto-Filtered Story-to-Dashboard Sync:** Returning from any story page (`index.html?focus=...`) automatically filters all four charts to that road user group with a one-click reset banner.
* **On-Demand Exploration Guide:** A `? How to Explore` modal dialog provides a 4-step walkthrough without cluttering the main dashboard layout.
* **Live KPI Synchronization:** Hovering over any age bar in Q4 isolates that cohort and dynamically recalculates *Total Cases* and *Average Bed Days*.

---

## Project Structure

```text
cats-viz-project/
├── index.html                      # Main 2x2 interactive dashboard & modal exploration guide
├── story.html                      # Dedicated deep-dive story page (?user=...)
├── README.md                       # Project documentation
├── data/
│   ├── annual_ic_road_user.csv     # Annual hospitalisations across 12 road user categories
│   └── crash_details.csv           # Disaggregated data by year, age, sex, counterparty & bed days
└── assets/
    ├── css/
    │   ├── style.css               # Base layout, typography, and navigation styling
    │   └── visualization.css       # 2x2 grid, chart controls, modal, and story page styling
    ├── img/
    │   └── cat-logo-dark.png       # Team logo
    └── js/
        ├── shared-constants.js     # Centralized SVG layout dimensions & domain constants
        ├── line-chart.js           # Q1: Multi-line chart with Y-axis zoom & series-break tooltips
        ├── diverging-chart.js      # Q2: Diverging bar chart for net year-over-year change
        ├── counterparty-chart.js   # Q3: Proportional treemap with smart label truncation
        ├── age-chart.js            # Q4: Stacked age-gender bar chart & live KPI sync
        ├── story-controller.js     # Modal guide & URL-based story-to-dashboard filter sync
        └── story-page.js           # Dynamic content renderer for story.html
```

---

## How to Run Locally

Because D3.js loads CSV datasets via `fetch()`, the project must be served through a local web server rather than opening `index.html` directly via `file://`.

### Option 1: VS Code Live Server (Recommended)
1. Open the repository folder in **Visual Studio Code**.
2. Install the **Live Server** extension.
3. Right-click `index.html` and select **Open with Live Server**.

### Option 2: Python HTTP Server
```bash
git clone https://github.com/qd83/cats-viz-project.git
cd cats-viz-project
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

---

## Data Source & Methodological Notes

* **Official Data Source:** Bureau of Infrastructure and Transport Research Economics (BITRE) & Australian Institute of Health and Welfare (AIHW), [Hospitalised Injury — National Road Safety Data (2011–2021)](https://www.bitre.gov.au/resource/road-safety/hospitalised-injury).
* **Series Breaks (`2012*` & `2017*`):** Administrative changes in hospital admission criteria in Victoria (2012) and New South Wales (2017) created discontinuities in national time-series counts. Hover over the dashed reference lines in Q1 for details.

---

## Team

* **Cats Viz Team** — COS30045 Data Visualisation, Swinburne University of Technology (2026).
