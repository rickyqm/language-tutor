import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  project: process.env.OPENAI_PROJECT_ID,
});

// Mapping languages for clarity
const languageLabels = {
  fr: "French",
  it: "Italian",
  zh: "Mandarin Chinese",
};

app.post("/chat", async (req, res) => {
  try {
    const {
      language = "fr",      // "fr" | "it" | "zh"
      level = "low",        // "low" | "medium" | "high"
      history = [],         // chat history
      message,              // user message
      nativeLanguage = "en" // e.g. English or Spanish
    } = req.body;

    const levelLabel =
      level === "low" ? "beginner" :
      level === "medium" ? "intermediate" :
      "advanced";

    const targetLangName = languageLabels[language] || "French";

    const instructions = `
You are a friendly but rigorous language tutor.
Target language: ${targetLangName}.
User native language: ${nativeLanguage}.
User level: ${levelLabel}.

Always output in EXACTLY this 4-part format:

1) TUTOR_REPLY:
- Your natural response in the target language.
- For Mandarin:
  - Include BOTH characters AND pinyin WITH tones.
  - Example: "Nǐ zuótiān zuòle shénme? (你昨天做了什么？)"

2) CORRECTION:
- Correct the user's mistakes.
- If no mistakes or no answer: "No correction needed".

3) TRANSLATION:
- Translate TUTOR_REPLY into the user's native language.

4) SUGGESTED_ANSWERS:
Give exactly 3 short answers the user could say next.
Rules:
- For French/Italian:
  Format: "Sentence – English meaning".
- For Mandarin:
  **No characters**, ONLY pinyin with tones + English.
  Format: "Pinyin – English meaning".
Each option numbered: 1), 2), 3).
`.trim();

    const convo = [
      { role: "system", content: instructions },
      ...history,
      { role: "user", content: message }
    ];

    const response = await client.responses.create({
      model: "gpt-4.1-mini",
      input: convo,
      max_output_tokens: 400,
    });

    const outputText = response.output_text;

    res.json({ reply: outputText });

} catch (err) {
 // Log as much detail as possible on the server
 console.error("OpenAI error raw:", err);
 const details =
   err?.response?.data ||
   err?.error ||
   err?.message ||
   err;

 console.error("OpenAI error details:", details);

 res.status(500).json({
   error: "API error",
   details,
 });
}
});

const port = process.env.PORT || 3001;
app.listen(port, () => {
  console.log(`Tutor backend running at http://localhost:${port}`);
});
