# Yad Quiz Generator

A web app that takes a story and a question count, sends them to a Node.js backend, uses **Groq AI** (free) to generate vocabulary questions in English/Kurdish/Arabic, and returns a downloadable `.js` file ready to upload to Yad's quiz app.

---

## How it works

1. User pastes a story and picks how many questions
2. Frontend sends a POST request to `/api/generate`
3. Backend sends the story to Groq AI (llama3-70b) with a structured prompt
4. Groq returns JSON matching Yad's quiz schema
5. Frontend wraps it in `export default ...` and creates a downloadable file

---

## Setup

### 1. Get a free Groq API key
- Go to [console.groq.com](https://console.groq.com)
- Sign up → API Keys → Create API Key → Copy it

### 2. Install dependencies
```bash
npm install
```

### 3. Create your .env file
```bash
cp .env.example .env
```
Open `.env` and replace `your_groq_api_key_here` with your real key.

### 4. Run the server
```bash
npm start
```

### 5. Open in browser
```
http://localhost:3000
```

---

## API

### POST /api/generate
```json
{
  "story": "your story text here",
  "nquestions": 5
}
```

Returns a JSON object matching the schema:
```json
{
  "title": "Story Title",
  "chapters": {
    "1": [
      {
        "q": "Sentence with target *word*.",
        "v": "B2",
        "e": "Correct|D1|D2|D3|D4",
        "k": "Kurdish Correct|D1|D2|D3|D4",
        "a": "Arabic Correct|D1|D2|D3|D4"
      }
    ]
  }
}
```

---

## Project structure
```
yad-quiz-generator/
├── server.js          ← Node.js backend (Groq AI)
├── package.json
├── .env.example       ← copy to .env and add your key
├── .gitignore
├── README.md
└── public/
    └── index.html     ← frontend UI
```
