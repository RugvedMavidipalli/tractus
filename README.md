# Tractus

> A branching workspace for connected thinking and AI-assisted study.

Tractus is a learning workspace for turning course material into connected
conversations and practical study aids. Instead of keeping every question in
one long chat, you can branch from a selected passage, follow a focused thread,
and keep the surrounding context attached to the idea you are exploring.

It is built for learners who want to understand source material, ask better
follow-up questions, and turn those conversations into notes, summaries,
flashcards, and quizzes.

> **Status: work in progress.** The authenticated workspace, branching tutor,
> and study panels are implemented, but the product is still changing. Expect
> rough edges and breaking changes while the core experience is developed.

## Contents

- [What is implemented](#what-is-implemented)
- [Demo and screenshots](#demo-and-screenshots)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Local development](#local-development)
- [Configuration](#configuration)
- [Available scripts](#available-scripts)
- [Project structure](#project-structure)
- [Persistence and backend](#persistence-and-backend)
- [Roadmap and WIP notes](#roadmap-and-wip-notes)
- [Contributing](#contributing)
- [License](#license)

## What is implemented

### Workspace and sessions

- Sign up and sign in with an account-backed workspace.
- Create, switch between, rename, and delete learning sessions.
- Navigate a persistent conversation tree made up of a root conversation and
  focused branches.
- Copy the current page URL to the clipboard and switch between light and dark
  themes (or follow the system theme).

### Source material and concepts

- Paste a syllabus, textbook chapter, or lecture transcript into the **Files**
  panel.
- Upload PDF, Markdown, or plain-text source material. PDFs are parsed on the
  server before processing.
- Extract an ordered list of concepts from the source material and open any
  concept in a detail view with generated explanatory notes and a related chat.
- Long source inputs are truncated to the first approximately 20,000
  characters for AI processing. Uploaded files are limited to 15 MB.

### AI Tutor and focused threads

- Chat with a streaming AI tutor using an OpenAI-compatible provider.
- Render assistant responses as Markdown.
- Select text in a conversation and choose **Reply in thread** to create a
  focused branch anchored to that excerpt.
- Open nested replies in Slack-like thread panels while keeping the main
  conversation available.
- Include the branch excerpt and relevant ancestor conversation in the tutor's
  context so follow-up questions stay focused.

### Study panels

The workspace includes the following panels:

- **AI Notes** — generate concise, structured notes with source-chunk
  references, ask for more explanation, regenerate, and download Markdown.
- **AI Summary** — generate a structured, section-based study summary from
  pasted or uploaded material and download it as text.
- **AI Flashcards** — generate a review card from a conversation branch, browse
  the card set, filter by topic, mark favorites, edit or delete cards, and
  export JSON or CSV.
- **AI Quizzes** — generate fill-in-the-blank and multiple-choice questions
  from source material, answer or skip them, see correctness feedback, and
  retry a completed quiz.
- **Spaced review** — rate flashcards as Again, Hard, Good, or Easy; filter to
  due cards; and open a due-review session from the tutor panel.

AI-powered panels require an API key. Without one, the authenticated workspace
and saved conversations still work, while AI requests report that no provider
is configured.

## Demo and screenshots

There is no hosted demo or screenshot asset checked into the repository yet.
This section will be updated as the UI stabilizes. To try Tractus today, run it
locally using the instructions below.

## Tech stack

- [Next.js](https://nextjs.org/) App Router with [React](https://react.dev/)
  and TypeScript
- [Material UI](https://mui.com/) for the component system and color schemes,
  with [Lucide](https://lucide.dev/) icons
- [AI SDK](https://ai-sdk.dev/) and its OpenAI-compatible provider adapter for
  streaming chat and structured AI generation
- [Prisma](https://www.prisma.io/) with SQLite through
  [`better-sqlite3`](https://github.com/WiseLibs/better-sqlite3)
- [Zustand](https://zustand.docs.pmnd.rs/) for client state, including the
  current local review-card store
- [`unpdf`](https://github.com/unjs/unpdf) for PDF text extraction,
  [`react-markdown`](https://github.com/remarkjs/react-markdown), and
  [`remark-gfm`](https://github.com/remarkjs/remark-gfm) for Markdown content
- ESLint, TypeScript, and Vitest for checks and tests

## Prerequisites

- Node.js and npm
- An OpenAI-compatible API key if you want to use chat, concept extraction,
  notes, summaries, flashcards, or quizzes
- OpenSSL is useful for generating a local `AUTH_SECRET`; a development
  fallback exists when it is unset, but production requires an explicit secret

No separate database server is required for local development: Tractus uses a
SQLite file managed by Prisma.

## Local development

```bash
git clone https://github.com/RugvedMavidipalli/tractus.git
cd tractus
npm install
cp .env.example .env
npx prisma migrate dev
npm run dev
```

Then open `http://localhost:3000` and create an account at `/signup`.

`npm install` runs `prisma generate` through the repository's `postinstall`
script. If you pull Prisma schema changes without reinstalling dependencies,
run `npx prisma generate` again. The development database is created at
`prisma/dev.db` by the default configuration.

## Configuration

The repository includes [`.env.example`](.env.example):

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Prisma SQLite connection string. The example uses `file:./prisma/dev.db`. |
| `AUTH_SECRET` | Secret used to sign session cookies. Generate one with `openssl rand -base64 32`. |
| `AI_API_KEY` | API key for the configured OpenAI-compatible provider. |
| `AI_BASE_URL` | Provider base URL; defaults to `https://api.openai.com/v1`. |
| `AI_MODEL` | Model name; the example defaults to `gpt-4o-mini`. |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | Accepted aliases for the corresponding `AI_*` settings. |

AI settings are optional for browsing the app and saving conversations, but are
needed for AI responses and generated study material. Do not commit `.env` or
any API keys.

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Start the production server after a build. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run TypeScript without emitting files. |
| `npm test` | Run the Vitest test suite once. |

## Project structure

```text
app/
├── page.tsx                 # Authenticated workspace entry point
├── login/ and signup/       # Account screens
└── api/                     # Auth, sessions, branches, chat, and study APIs
components/                  # Workspace shell, tutor, threads, and study panels
hooks/                       # Client hooks such as text selection
lib/
├── auth/                    # Cookie, password, and session helpers
├── generated/prisma/        # Generated Prisma client (ignored by Git)
├── api-client.ts            # Browser client for session/branch APIs
└── study helpers            # Notes, summaries, quizzes, cards, and tree logic
prisma/
├── schema.prisma            # User, session, and conversation-branch models
└── migrations/              # SQLite schema migrations
store/
├── tree-store.ts            # Client tree state and backend write-through
└── review-store.ts          # Persisted browser review-card state
proxy.ts                     # Auth protection for pages and API routes
```

Tests are colocated with the relevant helpers and API routes.

## Persistence and backend

- Users, sessions, branches, branch metadata, and serialized chat messages are
  stored in SQLite through Prisma.
- Session and branch API routes verify ownership before reading or changing
  data. Authenticated requests use a signed session cookie.
- Conversation changes are written through to the backend while the UI updates
  optimistically.
- Review cards and spaced-repetition schedules currently use a Zustand store
  persisted to browser `localStorage`. They are not yet server-persisted or
  synchronized across devices.
- Generated source-panel results are produced on demand; the current schema
  does not store notes, summaries, quizzes, or uploaded source files as
  first-class records.

## Roadmap and WIP notes

The repository does not currently include a formal roadmap. The clearest
documented next area is the TODO in `store/review-store.ts`: migrate review
cards and schedules from browser-only storage to per-user, server-persisted
data.

Until then:

- Configure an AI provider to use the tutor and generated study panels.
- Treat local review-card data as device-local and disposable during
  development.
- Expect the UI, API, and data model to evolve as Tractus moves toward a more
  complete learning workspace.

## Contributing

Contributions and focused bug reports are welcome. There is not yet a separate
`CONTRIBUTING.md`, so the recommended workflow is:

1. Create a focused branch for your change.
2. Keep the change scoped and update the README or tests when behavior changes.
3. Run the relevant checks before opening a pull request:

   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```

4. In a pull request, describe the user-visible behavior, setup required to
   verify it, and any known limitations. Never include API keys or local
   database files.

For AI-related changes, also verify the no-key path and document any provider
or model assumptions.

## License

No `LICENSE` file or license declaration is currently tracked in this
repository. Until the project adds one, treat Tractus as unlicensed and check
with the maintainers before redistributing or incorporating the code into
another project.

<!-- test PR: verifying CI/PR workflow, safe to ignore -->
