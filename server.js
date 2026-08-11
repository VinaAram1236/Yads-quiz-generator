// =============================================================================
// server.js — Yad Quiz Generator Backend
// =============================================================================
// HOW TO RUN:
//   1. Go to console.groq.com → sign up free → create an API key
//   2. Rename .env.example to .env and paste your key inside
//   3. Run: npm install
//   4. Run: npm start
//   5. Open: http://localhost:3000
// =============================================================================

require("dotenv").config();
const express = require("express");
const cors    = require("cors");
const Groq    = require("groq-sdk");

const app  = express();
const PORT = process.env.PORT || 3000;
function cleanJsonText(text) {
  let result = String(text || "").trim();
  result = result.replace(/^```(?:json)?\s*/i, "");
  result = result.replace(/```$/i, "");
  result = result.replace(/[“”]/g, '"');
  result = result.replace(/[‘’]/g, "'");
  result = result.replace(/\r/g, "");
  result = result.replace(/\u2028|\u2029/g, "");
  const firstBrace = result.indexOf('{');
  const lastBrace  = result.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || firstBrace > lastBrace) {
    return result;
  }
  return result.slice(firstBrace, lastBrace + 1).trim();
}
function safeParseJson(text) {
  const normalized = String(text || "").trim();
  try {
    return JSON.parse(normalized);
  } catch (err) {
    const cleaned = normalized
      .replace(/([\r\n\t])/g, "")
      .replace(/\u201c|\u201d/g, '"')
      .replace(/\u2018|\u2019/g, "'")
      .replace(/,\s*([}\]])/g, '$1')
      .replace(/([\{,\[])(\s*)'([^']*)'(?=\s*:)/g, '$1"$3"')
      .replace(/([:\[,\{]\s*)'([^']*)'(?=\s*[\},\]])/g, '$1"$2"')
      .replace(/([:\[,\{]\s*)"([^"\\]*(\\.[^"\\]*)*)"(?=\s*[\},\]])/g, '$1"$2"')
      .replace(/"([^"]*)"\s*:/g, '"$1":');
    try {
      return JSON.parse(cleaned);
    } catch (err2) {
      try {
        return Function('"use strict"; return (' + cleaned + ')')();
      } catch (err3) {
        throw err;
      }
    }
  }
}
// ── MIDDLEWARE ────────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.static("public"));   // serves index.html from the /public folder

// ── GROQ CLIENT ───────────────────────────────────────────────────────────────
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// =============================================================================
// POST /api/generate
// Body: { story: string, nquestions: number }
// Returns: JSON object matching Yad's quiz app schema
// =============================================================================
app.post("/api/generate", async (req, res) => {
  const { story, nquestions } = req.body;

  // ── VALIDATION ────────────────────────────────────────────────────────────
  if (!story || story.trim().length === 0) {
    return res.status(400).json({ error: "Please provide a story." });
  }

  if (!nquestions || nquestions < 1) {
    return res.status(400).json({ error: "Please provide a valid number of questions." });
  }

  const count = Math.min(parseInt(nquestions), 100);

  // Extract first line to use as the title
  const firstLine = story.trim().split("\n")[0].slice(0, 60);

  // ── PROMPT ────────────────────────────────────────────────────────────────
  // We tell Groq exactly what JSON format to return so it matches
  // the schema Yad's quiz app expects.
  const prompt = `You are an English vocabulary quiz generator.

Read the story below and generate exactly ${count} vocabulary questions from it.

STORY:
"""
${story.trim()}
"""

For each question you must:
1. Pick an important vocabulary word from the story.
2. Write a sentence from or based on the story that uses that word — wrap the target word in asterisks like *word*.
3. You may also use relevant outside knowledge to make the sentence, question, or examples more meaningful, as long as the target word is still connected to the story.
4. Provide the CEFR vocabulary level: A1, A2, B1, B2, C1, or C2.
5. Provide 5 answer options: the correct English meaning first, then 4 English distractors.
6. Provide the same 5 options translated to Kurdish (Sorani).
7. Provide the same 5 options translated to Arabic.

Return ONLY a valid JSON object in this EXACT format. Respond with JSON only and do not include any surrounding text.

{
  "title": "${firstLine}",
  "chapters": {
    "1": [
      {
        "q": "Sentence with target *word* in asterisks.",
        "v": "B2",
        "e": "Correct English|Distractor1|Distractor2|Distractor3|Distractor4",
        "k": "Kurdish Correct|Kurdish D1|Kurdish D2|Kurdish D3|Kurdish D4",
        "a": "Arabic Correct|Arabic D1|Arabic D2|Arabic D3|Arabic D4"
      }
    ]
  }
}

The array under "1" must contain exactly ${count} question objects.
Each "e", "k", and "a" field must have exactly 5 options separated by the | character.
The correct answer is always the FIRST option in each field.
If you cannot produce exactly ${count} question objects, do not return a partial result; instead, return a valid JSON object that still obeys the format.
`;

  try {
    // ── CALL GROQ ─────────────────────────────────────────────────────────────
    let quizData;
    const maxAttempts = 2;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const completion = await groq.chat.completions.create({
        model:    "openai/gpt-oss-120b",      // recommended supported Groq model
        messages: [
          {
            role:    "system",
            content: "You are a vocabulary quiz generator. Respond only with one valid JSON object and no other text. Do not include markdown fences, code blocks, headers, comments, or any extra explanation. If your response is not valid JSON, return {}.",
          },
          {
            role:    "user",
            content: prompt,
          },
        ],
        temperature: 0.2,
        max_completion_tokens: 4096,
      });

      const rawText = completion.choices[0]?.message?.content || "";
      const jsonText = cleanJsonText(rawText);

      try {
        quizData = safeParseJson(jsonText);
      } catch (err) {
        if (attempt === maxAttempts) {
          return res.status(500).json({
            error: "AI returned invalid JSON. Please try again.",
          });
        }
        continue;
      }

      const questions = quizData?.chapters?.["1"];
      if (Array.isArray(questions) && questions.length === count) {
        return res.status(200).json(quizData);
      }

      if (attempt === maxAttempts) {
        return res.status(500).json({
          error: `AI returned ${Array.isArray(questions) ? questions.length : 0} questions instead of ${count}. Please try again.`,
        });
      }
    }

    return res.status(500).json({
      error: "AI returned invalid JSON. Please try again.",
    });

  } catch (err) {
    console.error("Groq API error:", err.message);
    return res.status(500).json({
      error: "Failed to generate quiz: " + err.message,
    });
  }
});

// =============================================================================
// GET /health — quick server check
// =============================================================================
app.get("/health", (req, res) => {
  res.json({ status: "ok", message: "Yad Quiz Generator is running!" });
});

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// =============================================================================
// START
// =============================================================================
app.listen(PORT, () => {
  console.log("================================================");
  console.log(`  Yad Quiz Generator running on port ${PORT}`);
  console.log(`  Open: http://localhost:${PORT}`);
  console.log("================================================");
});
