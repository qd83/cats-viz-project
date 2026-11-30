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
// gather elements with class="faq-question" into a collection called questions
const questions = document.querySelectorAll(".faq-question");

// run code for each element inside questions
questions.forEach(question => {
    question.addEventListener("click", () => { // run function() when clicked
        const answer = question.nextElementSibling; // get the answer designed to be next to the question in HTML

        answer.classList.toggle("active"); 
    });

});

