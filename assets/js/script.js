// gather elements with class="faq-question" into a collection called questions
const questions = document.querySelectorAll(".faq-question");

// run code for each element inside questions
questions.forEach(question => {
    question.addEventListener("click", () => { // run function() when clicked
        const answer = question.nextElementSibling; // get the answer designed to be next to the question in HTML

        answer.classList.toggle("active"); 
    });

});

