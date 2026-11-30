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
(() => {
    const STORIES = {
        "Pedal cyclist": {
            eyebrow: "DEEP-DIVE STORY · VULNERABLE ROAD USER",
            title: "Pedal Cyclists: Why Single-Vehicle Falls Outnumber Car Collisions",
            lead: "While motorised traffic dropped during 2020 lockdowns, cycling hospitalisations surged—revealing an overlooked infrastructure crisis driven primarily by non-collision falls.",
            total: "75,362",
            sex: "78.5% Male · Peak Age: 40–64 (40.3%)",
            shift: "+1,030 (+14.1%)",
            shiftClass: "is-danger",
            cause: "Single-Vehicle Fall",
            causeSub: "44.3% (33,419 cases) vs. 21.4% Car/Van",
            bed: "2.95 days",
            bedSub: "Climbs to 7.18 days for ages 75+",
            insight:
                "Between 2011 and 2021, pedal cyclists recorded 75,362 hospitalisations, rising sharply from 7,302 in 2019 to 8,332 in 2020 (+14.1%). Contrary to public perception, 44.3% of all cyclist hospitalisations (33,419 cases) are caused by non-collision or single-vehicle falls rather than collisions with cars or vans (21.4%). Middle-aged riders (40–64) account for the highest volume, while riders aged 75+ face more than double the average hospital stay.",
            warning:
                "Painted bike lanes alone cannot solve cyclist trauma when nearly half of hospitalisations involve single-vehicle falls. Urban and transport planners must prioritize physically separated cycleways, smooth pavement maintenance, rapid pothole repair, flush drainage grates, and regular sweeping of gravel or wet debris.",
            actions: [
                "Always wear a certified, properly fitted helmet and use high-visibility front/rear lights.",
                "Inspect tire pressure, brakes, and drivetrain before riding—especially on wet or uneven paths.",
                "Reduce speed on shared paths, tight bends, painted road markings, and loose gravel.",
                "Riders aged 40+ returning to cycling should consider wider tires for better grip and stability."
            ]
        },
        "Car driver": {
            eyebrow: "DEEP-DIVE STORY · HIGHEST OVERALL VOLUME",
            title: "Car Drivers: High-Volume Collisions and Roadside Fixed-Object Hazards",
            lead: "Car drivers represent the largest share of road hospitalisations in Australia, with over three-quarters driven by vehicle-to-vehicle impacts and collisions with trees or poles.",
            total: "135,063",
            sex: "51.9% Male · Peak Age: 40–64 (31.4%)",
            shift: "-1,265 (-9.4%)",
            shiftClass: "is-safe",
            cause: "Car, Pick-up or Van",
            causeSub: "54.6% (73,692 cases) · 24.2% Fixed Objects",
            bed: "4.56 days",
            bedSub: "Climbs to 8.56 days for ages 75+",
            insight:
                "Car drivers accounted for 135,063 hospitalisations from 2011 to 2021—the highest volume of any road user group—with a nearly even gender split (51.9% male). Although 2020 lockdowns temporarily reduced cases by 1,265 (-9.4%), numbers rebounded to 13,327 in 2021. More than half of admissions (54.6%) stem from collisions with another car, pick-up, or van, while 24.2% involve striking fixed roadside objects such as trees or poles.",
            warning:
                "With nearly 1 in 4 driver hospitalisations caused by fixed-object impacts, forgiving road design is critical. Planners should expand wire-rope median and roadside barriers, clear hazardous roadside zones on regional highways, install tactile rumble strips, and implement speed calming at high-conflict intersections.",
            actions: [
                "Maintain safe following distances and avoid mobile phone distraction at all times.",
                "Take mandatory 15-minute fatigue breaks every two hours on regional or highway drives.",
                "Prioritize vehicles equipped with Autonomous Emergency Braking (AEB) and Lane-Keep Assist.",
                "Older drivers (75+) should schedule regular vision checks and avoid high-speed dusk/night driving when possible."
            ]
        },
        Motorcyclist: {
            eyebrow: "DEEP-DIVE STORY · HIGHEST INJURY SEVERITY",
            title: "Motorcyclists: Severe Trauma and Elevated Hospital Bed Stays",
            lead: "Despite lower total volume than car drivers, motorcyclists suffer the longest average hospital stays among the top three road user groups—averaging 5.46 days per admission.",
            total: "92,322",
            sex: "89.6% Male · Peak Age: 40–64 (36.3%)",
            shift: "-240 (-2.7%)",
            shiftClass: "is-safe",
            cause: "Single-Vehicle Fall",
            causeSub: "41.1% (37,932 cases) · 25.7% Car/Van",
            bed: "5.46 days",
            bedSub: "Climbs to 11.91 days for ages 75+",
            insight:
                "Motorcyclists recorded 92,322 hospitalisations between 2011 and 2021, with males representing an overwhelming 89.6% of all cases. Unlike car drivers, motorcyclist hospitalisations dipped only slightly in 2020 (-2.7%). Non-collision / single-vehicle falls drive 41.1% of admissions (37,932 cases), followed by collisions with cars or vans (25.7%). Crucially, injury severity is acute: riders average 5.46 bed days, soaring to 11.91 days for riders aged 75+.",
            warning:
                "High single-vehicle fall rates combined with severe trauma require motorcycle-specific road engineering. Planners should install underrun protection barriers on highway curves, upgrade curve-warning signage, maintain high-friction asphalt on bends, and eliminate sightline obstructions at intersections.",
            actions: [
                "Wear full abrasion-resistant protective gear (certified helmet, jacket, gloves, pants, and boots) on every ride.",
                "Choose motorcycles fitted with Anti-lock Braking Systems (ABS) to prevent wheel lockup during sudden stops.",
                "Manage cornering speed conservatively on unfamiliar regional roads and watch for gravel or oil slicks.",
                "Position yourself for maximum visibility in car blind spots and anticipate turning vehicles at intersections."
            ]
        }
    };

    const params = new URLSearchParams(window.location.search);
    const requested = params.get("user");
    const activeKey = STORIES[requested] ? requested : "Pedal cyclist";
    const s = STORIES[activeKey];

    document.title = `${activeKey} Story | Australian Road Trauma Dashboard`;
    document.getElementById("sp-breadcrumb-name").textContent = activeKey;
    document.getElementById("sp-eyebrow").textContent = s.eyebrow;
    document.getElementById("sp-title").textContent = s.title;
    document.getElementById("sp-lead").textContent = s.lead;

    document.getElementById("sp-stat-total").textContent = s.total;
    document.getElementById("sp-stat-sex").textContent = s.sex;

    const shiftEl = document.getElementById("sp-stat-shift");
    shiftEl.textContent = s.shift;
    shiftEl.classList.add(s.shiftClass);

    document.getElementById("sp-stat-cause").textContent = s.cause;
    document.getElementById("sp-stat-cause-sub").textContent = s.causeSub;
    document.getElementById("sp-stat-bed").textContent = s.bed;
    document.getElementById("sp-stat-bed-sub").textContent = s.bedSub;

    document.getElementById("sp-insight-body").textContent = s.insight;
    document.getElementById("sp-warning-body").textContent = s.warning;

    const listEl = document.getElementById("sp-action-list");
    listEl.innerHTML = s.actions.map(item => `<li>${item}</li>`).join("");

    // Highlight active switcher pill & nav link
    document.querySelectorAll("[data-switch]").forEach(el => {
        el.classList.toggle("is-active", el.dataset.switch === activeKey);
    });
    document.querySelectorAll("[data-nav-user]").forEach(el => {
        el.classList.toggle("current-page", el.dataset.navUser === activeKey);
    });
    // Link CTA button directly to auto-filtered dashboard for this road user
    const ctaLink = document.getElementById("sp-cta-link");
    if (ctaLink) {
        ctaLink.href = `index.html?focus=${encodeURIComponent(activeKey)}`;
        ctaLink.textContent = `Explore ${activeKey} in Interactive Dashboard →`;
    }
})();
