# Tractus

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `OPENAI_API_KEY` for the streaming `POST /api/chat` route. The route accepts
Vercel AI SDK UI messages plus an optional `systemPrompt`. `POST /api/classify`
accepts `{ "text": "..." }` and deterministically returns one of `default`,
`glossary`, `code`, or `timeline`.
