# Mila Yomit – AI Hebrew Word of the Day

An AI agent that asks which topic I'm learning and gives me a Hebrew word
of the day for it, with its meaning and an example sentence. I can also
listen to both the word and the sentence out loud.

## Features
- Choose any topic (food, travel, pizza, weather...)
- Known topics come from `words.json`; any other topic is created by AI
- Same word all day; "I know it" saves the word and shows a new one
- Listen to the word and the sentence in Hebrew
- Remembers the last topic, learned words, and today's AI words

## Tech
JavaScript, DOM, Fetch + async/await, JSON, LocalStorage,
Speech Synthesis, Node.js + Express backend with the Gemini API.

## How to run
1. `npm install`
2. Create a `.env` file (see `.env.example`) with your free Gemini API key
   from Google AI Studio
3. `npm start`
4. Open http://localhost:3000