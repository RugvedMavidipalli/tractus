# Tractus

A spatial AI notebook for branching a conversation directly from selected text,
switching branches into structured lenses, and navigating the resulting idea graph.

## Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `AI_API_KEY` to enable streamed assistant responses. `AI_BASE_URL` can point
to any OpenAI-compatible provider and `AI_MODEL` selects its model. Tractus
remains useful without a key: threads, branches, lenses, and the graph persist
locally, while the composer reports that AI is unavailable.

Useful checks: `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
