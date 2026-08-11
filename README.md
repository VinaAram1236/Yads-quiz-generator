# Yad Quiz Generator

A refined AI-powered story-to-vocabulary quiz generator built for Yad.

This project takes any short story, generates an intelligent vocabulary quiz from it, and produces a ready-to-download JavaScript file for Yad’s quiz engine. The app is designed to be simple to use, reliable in output, and compatible with multiple languages.

---

## Why this exists

Yad Quiz Generator exists to remove the manual work from quiz creation. Instead of spending time writing questions, answer choices, and translations, you can generate a complete quiz structure with a single prompt.

The main goals of the project are:
- turn narrative text into educational quiz content
- preserve the connection between story context and vocabulary questions
- generate responses consistently formatted for downstream use
- support English vocabulary plus Kurdish and Arabic translations

This tool is especially useful for teachers, content authors, and learning platforms that need quick quiz generation without additional editing.

---

## What it does

The app provides a clean browser interface, then uses a Node.js backend to perform the following steps:

1. Collect story text and question count from the user.
2. Send those values to the backend API endpoint at `/api/generate`.
3. Build a carefully formatted prompt and submit it to Groq AI.
4. Receive structured quiz output from the AI model.
5. Validate that output and convert it into a downloadable `story_data.js` file.
6. Present the file to the user with a preview of the generated JSON.

This flow keeps the UI light while offloading the content generation to the AI backend.

---

## Key features

- single-page web interface with form validation
- AI-based quiz generation from arbitrary story text
- vocabulary-focused question generation with CEFR levels
- English answer options plus Kurdish and Arabic translations
- automatic output formatting for Yad’s quiz schema
- clear error handling for invalid input and AI parsing failures
- reusable JavaScript export file ready for consumption by Yad

---

## How the AI prompt works

The server constructs a strict, rule-based prompt so the AI returns one clean JSON object. It asks the model to generate:

- a title derived from the first line of the story
- one chapter object with the requested number of quiz items
- question text containing the target word wrapped in asterisks
- CEFR vocabulary level tags
- five English answer options with the correct answer first
- corresponding Kurdish and Arabic answer strings

The expected response format is:

```json
{
  "title": "Story Title",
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
```

Each answer field must contain exactly five pipe-separated options, and the correct response must always be the first option. If the AI output does not match this structure, the app reports an error and allows the user to retry.

---

## Project structure

The repository layout is intentionally minimal and easy to follow:

```text
yad-quiz-generator/
├── public/
│   └── index.html       # Frontend UI and client-side request logic
├── .env.example         # Example environment variables file
├── package.json         # Project metadata, dependencies, and scripts
├── README.md            # Project documentation
└── server.js            # Express backend and Groq AI integration
```

### File roles

- `public/index.html` contains the user interface and JavaScript for submitting the form and creating the download file.
- `server.js` receives requests, validates data, sends prompts to Groq AI, and parses the AI response.
- `.env.example` shows where to place the Groq API key needed for production use.
- `package.json` defines the dependencies and useful npm scripts.

---

## Setup and installation

Follow these steps to install and run the project locally.

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Create a local `.env` file by copying the example file, then add your Groq API key.

```bash
copy .env.example .env
```

Update the `.env` file with your API key:

```env
GROQ_API_KEY=your_groq_api_key_here
```

### 3. Start the server

Run the backend server with the standard npm script.

```bash
npm start
```

### 4. Open the frontend

Point your browser to:

```text
http://localhost:3000
```

The app will load and allow you to paste a story and generate quiz content.

---

## Local development

For development and iterative testing, use `nodemon` to reload the server automatically when files change.

```bash
npm run dev
```

This is especially useful when refining the backend prompt or adjusting the frontend behavior.

---

## API usage

### POST `/api/generate`

This endpoint accepts a JSON payload in the request body:

```json
{
  "story": "Once upon a time...",
  "nquestions": 5
}
```

The response returns a JSON object with the generated quiz structure.

Example response shape:

```json
{
  "title": "Once upon a time...",
  "chapters": {
    "1": [ /* quiz data */ ]
  }
}
```

If the AI response cannot be parsed as valid JSON, the server returns a descriptive error message.

---

## Implementation details

### Backend behavior

- `server.js` uses Express to create a small API.
- It applies request validation to ensure the story and question count are present.
- The prompt is built with explicit formatting instructions.
- Responses are parsed with a fallback strategy to handle common AI formatting issues.
- The server returns an error if the AI does not produce the expected number of questions.

### Frontend behavior

- The form is contained in `public/index.html` and uses plain JavaScript.
- It validates input before sending a request.
- It shows error messages if the server returns an issue.
- On success, it builds a downloadable JS file in the browser and displays the preview.

---

## Possible improvements

This project is a strong foundation for quiz generation, and there are several ways to extend it:

- add a progress indicator for AI generation
- support multiple chapters or sectioned quizzes
- store generated quizzes on the server for reuse
- add additional language translations beyond Kurdish and Arabic
- improve prompt resilience with more structured schema enforcement
- add a dedicated admin or preview page

---

## License

This project is released under the MIT License.
