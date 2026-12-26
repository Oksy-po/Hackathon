// ===== 1. Backup words, loaded from words.json =====
let topics = {};

async function loadWords() {
    try {
        const response = await fetch("words.json");
        topics = await response.json();
    } catch (error) {
        console.log("Could not load words.json");
    }
}


// ===== 2. Find the elements on the page =====
// Screen 1
const topicScreen = document.getElementById("topic-screen");
const lastTopic = document.getElementById("last-topic");
const input = document.getElementById("topic-input");
const button = document.getElementById("get-word-btn");
const result = document.getElementById("result");

// Screen 2 (the card)
const wordCard = document.getElementById("word-card");
const cardTopic = document.getElementById("card-topic");
const cardDate = document.getElementById("card-date");
const cardHebrew = document.getElementById("card-hebrew");
const cardMeaning = document.getElementById("card-meaning");
const cardExample = document.getElementById("card-example");
const cardExampleMeaning = document.getElementById("card-example-meaning");
const cardKnown = document.getElementById("card-known");
const listenWordButton = document.getElementById("listen-word-btn");
const listenSentenceButton = document.getElementById("listen-sentence-btn");
const knowButton = document.getElementById("know-btn");
const backButton = document.getElementById("back-btn");


// ===== 3. Things the app remembers =====

// Words I already know (a list)
let learned = [];
const savedLearned = localStorage.getItem("learned");
if (savedLearned !== null) {
    learned = JSON.parse(savedLearned);
}

// Today's AI word for each topic (an object)
let aiWords = {};
const savedAiWords = localStorage.getItem("aiWords");
if (savedAiWords !== null) {
    aiWords = JSON.parse(savedAiWords);
}

// The word and topic on the card right now
let currentWord = null;
let currentTopic = null;


// ===== 4. Today's date as text, like "Sat Dec 26 2026" =====
function getToday() {
    return new Date().toDateString();
}


// ===== 5. Show the last topic on screen 1 =====
function showLastTopic() {
    const saved = localStorage.getItem("lastTopic");

    if (saved === null) {
        lastTopic.textContent = "";
    } else {
        lastTopic.textContent = `Last topic: ${saved}`;
        input.value = saved;
    }
}

showLastTopic();


// ===== 6. Ask the AI (through my server) for a word =====
// Gives back the word, or null if it failed.
async function fetchAiWord(topic) {
    const avoid = learned.join(",");

    try {
        const response = await fetch(`/api/word?topic=${topic}&avoid=${avoid}`);

        if (response.ok === false) {
            return null;
        }

        const word = await response.json();
        return word;
    } catch (error) {
        return null;
    }
}


// ===== 7. Backup: a word from words.json that I don't know yet =====
// Gives back the word, or null if there is none.
function getBackupWord(topic) {
    const words = topics[topic];

    if (words === undefined) {
        return null;
    }

    for (let i = 0; i < words.length; i++) {
        if (learned.includes(words[i].hebrew) === false) {
            return words[i];
        }
    }

    return null;
}


// ===== 8. Get a word for a topic =====
// Gives back the word, or null if nothing worked.
async function getWord(topic) {
    const today = getToday();
    const saved = aiWords[topic];

    // Step 1: do I already have today's word for this topic?
    if (saved !== undefined) {
        if (saved.date === today) {
            if (learned.includes(saved.word.hebrew) === false) {
                return saved.word;
            }
        }
    }

    // Step 2: ask the AI, and save the new word with today's date
    const newWord = await fetchAiWord(topic);

    if (newWord !== null) {
        aiWords[topic] = { date: today, word: newWord };
        localStorage.setItem("aiWords", JSON.stringify(aiWords));
        return newWord;
    }

    // Step 3: the AI failed, so try the backup words
    console.log("AI failed, trying words.json");
    return getBackupWord(topic);
}


// ===== 9. Fill the card with a word and show it =====
function showCard(topic, word) {
    currentWord = word;
    currentTopic = topic;

    cardTopic.textContent = topic;
    cardDate.textContent = getToday();
    cardHebrew.textContent = word.hebrew;
    cardMeaning.textContent = `${word.say} · ${word.meaning}`;
    cardExample.textContent = word.example;
    cardExampleMeaning.textContent = word.exampleMeaning;

    if (learned.includes(word.hebrew)) {
        cardKnown.textContent = "✓ You already know this word";
    } else {
        cardKnown.textContent = "";
    }

    localStorage.setItem("lastTopic", topic);

    // Switch screens
    result.textContent = "";
    topicScreen.hidden = true;
    wordCard.hidden = false;
}


// ===== 10. "Get my word" button =====
button.addEventListener("click", async function () {
    const topic = input.value.trim().toLowerCase();

    if (topic === "") {
        result.textContent = "Please type a topic first.";
        return;
    }

    result.textContent = `Finding a word about ${topic}...`;
    button.disabled = true;

    const word = await getWord(topic);

    if (word === null) {
        result.textContent = "Sorry, I could not get a word right now.";
    } else {
        showCard(topic, word);
    }

    button.disabled = false;
});


// ===== 11. "I know it" button: save the word, then show a new one =====
knowButton.addEventListener("click", async function () {
    // Save the word as learned (only once)
    if (learned.includes(currentWord.hebrew) === false) {
        learned.push(currentWord.hebrew);
        localStorage.setItem("learned", JSON.stringify(learned));
    }

    cardKnown.textContent = "✓ Great! Finding a new word...";
    knowButton.disabled = true;

    const newWord = await getWord(currentTopic);

    if (newWord === null) {
        cardKnown.textContent = "✓ Saved! But I could not get a new word right now.";
    } else {
        showCard(currentTopic, newWord);
    }

    knowButton.disabled = false;
});


// ===== 12. "← New topic" button =====
backButton.addEventListener("click", function () {
    result.textContent = "";
    showLastTopic();

    wordCard.hidden = true;
    topicScreen.hidden = false;
});


// ===== 13. Speak Hebrew text out loud =====
function speak(text) {
    speechSynthesis.cancel();

    const message = new SpeechSynthesisUtterance(text);
    message.lang = "he-IL";
    message.rate = 0.8;

    speechSynthesis.speak(message);
}

listenWordButton.addEventListener("click", function () {
    speak(currentWord.hebrew);
});

listenSentenceButton.addEventListener("click", function () {
    speak(currentWord.example);
});


// ===== 14. Pressing Enter in the text box = clicking the button =====
input.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
        button.click();
    }
});


// ===== 15. Start: load the backup words =====
loadWords();