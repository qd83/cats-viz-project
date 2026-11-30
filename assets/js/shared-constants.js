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
// Shared layout dimensions and margins for all charts
const margin = { top: 40, bottom: 50, left: 70, right: 50 };
const width = 900;
const height = 400;
const innerWidth = width - margin.left - margin.right;
const innerHeight = height - margin.top - margin.bottom;

// Shared domain constants across charts
const AGE_ORDER = ["0-7", "8-16", "17-25", "26-39", "40-64", "65-74", "75+"];
const SEX_KEYS = ["Male", "Female"];
const DEFAULT_ROAD_USER = "Pedal cyclist";
// Shared SVG canvas dimensions and margins (Q3 Treemap & Q4 Stacked Bar)
window.CHART_LAYOUT = Object.freeze({
  ageBar: {
    width: 580,
    height: 420,
    margin: Object.freeze({ top: 72, right: 24, bottom: 55, left: 68 }),
  },
  treemap: {
    width: 860,
    height: 440,
    margin: Object.freeze({ top: 44, right: 16, bottom: 16, left: 16 }),
  },
});
