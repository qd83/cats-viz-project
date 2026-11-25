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