// ===== 1. Load the tools =====
import express from "express";
import { GoogleGenAI } from "@google/genai";


// ===== 2. Create the server and the AI connection =====
const app = express();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });


// ===== 3. Show the files from the "public" folder =====
// (Always start the server with "npm start" from the MilaYomit folder)
app.use(express.static("public"));


// ===== 4. AI models to try, in order =====
const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];


// ===== 5. Route: give one Hebrew word about a topic =====
// The page asks: /api/word?topic=pizza&avoid=לחם,מים
app.get("/api/word", async function (req, res) {

    // Read what the page sent
    const topic = req.query.topic;
    let avoid = req.query.avoid;

    // No topic? Answer with an error and stop
    if (topic === undefined || topic === "") {
        res.status(400).json({ error: "Missing topic" });
        return;
    }

    // No words to avoid? Use empty text
    if (avoid === undefined) {
        avoid = "";
    }

    // A sentence about words to avoid (only if there are any)
    let avoidLine = "";
    if (avoid !== "") {
        avoidLine = `Do NOT use any of these words, the student already knows them: ${avoid}.`;
    }

    // The instructions for the AI
    const prompt = `You are a native Hebrew teacher for beginners.
Give me ONE useful, common Hebrew word about the topic "${topic}".
${avoidLine}
Rules:
- Use correct modern Hebrew spelling, without vowel marks (nikud).
- The example must be a short, simple, natural sentence (3 to 6 words).
- The example MUST contain the exact word from "hebrew".
- Put a normal space between every word in the sentence.
Answer in exactly this JSON format:
{
  "hebrew": "the word in Hebrew letters",
  "say": "how to pronounce it in English letters",
  "meaning": "the English meaning",
  "example": "a short, simple Hebrew sentence using the word",
  "exampleMeaning": "the English translation of the sentence"
}`;

    // Try each model, one by one
    for (let i = 0; i < models.length; i++) {
        const model = models[i];
        console.log(`Asking ${model}...`);

        try {
            // Ask the AI, and ask for a pure JSON answer
            const response = await ai.models.generateContent({
                model: model,
                contents: prompt,
                config: { responseMimeType: "application/json" }
            });

            // Turn the JSON text into an object
            const word = JSON.parse(response.text);

            // Quality check: the sentence must contain the word
            if (word.example.includes(word.hebrew)) {
                console.log(`${model} worked: ${word.hebrew}`);
                res.json(word);
                return; // success → stop here
            } else {
                console.log(`${model} gave a bad sentence: ${word.example}`);
            }
        } catch (error) {
            console.log(`${model} failed: ${error.message}`);
        }

        // If we are here, this model didn't work → the loop tries the next one
    }

    // Every model failed
    res.status(500).json({ error: "The AI could not create a word right now." });
});


// ===== 6. Start the server =====
app.listen(3000, function () {
    console.log("Server running on http://localhost:3000");
});