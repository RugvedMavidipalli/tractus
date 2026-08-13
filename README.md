# Tractus

A learning-tracking workspace: accounts, sessions, and a branching conversation
tree (chat is the input mechanism, not the product). Branch a conversation
directly from selected text, switch branches into structured lenses, and
navigate the resulting idea graph.

## Development

```bash
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

`npm install` runs `prisma generate` automatically (see the `postinstall`
script); re-run `npx prisma generate` yourself after pulling schema changes
without a fresh install. Sign up for an account at `/signup` — sessions and
branches are scoped per user and persisted in the SQLite database at
`prisma/dev.db` (via `DATABASE_URL` in `.env`).

Set `AUTH_SECRET` to a random string (`openssl rand -base64 32`) to sign
session cookies; a dev-only fallback is used automatically when unset outside
of production.

Set `AI_API_KEY` to enable streamed assistant responses. `AI_BASE_URL` can point
to any OpenAI-compatible provider and `AI_MODEL` selects its model. Tractus
remains useful without a key: threads, branches, and lenses are saved to your
account, while the composer reports that AI is unavailable.

Useful checks: `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`.
