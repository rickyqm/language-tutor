# Language Tutor (Backend + App)

## Backend (Node + Express)
Folder: `language-tutor-backend`

- Starts a server on PORT (default 3001).
- Endpoint: POST /chat
- Uses OpenAI (gpt-4o-mini or gpt-4.1-mini) as a language tutor.
- Responds with:
  1) TUTOR_REPLY
  2) CORRECTION
  3) TRANSLATION
  4) SUGGESTED_ANSWERS (3 options)

### Run backend

```bash
cd language-tutor-backend
npm install
node index.mjs

OPENAI_API_KEY=sk-...
OPENAI_PROJECT_ID=proj-...
PORT=3001

