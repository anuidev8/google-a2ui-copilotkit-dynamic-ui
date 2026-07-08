# A2UI Copilot Demo

A Next.js + CopilotKit demo using **real A2UI** (Agent-to-UI declarative
surfaces). The agent renders cards from the A2UI **Basic catalog** (Card,
Heading, Text, List, Button) instead of replying with plain text.

> About the original spec: the `a2ui: {}` runtime switch and the provider's
> `a2ui={{}}` prop you pasted are **real** CopilotKit v2 APIs. The only
> fictional part was the hand-written `respond()` returning
> `events:[{type:"surfaceUpdate"}]` — you don't write that. Instead, enabling
> A2UI makes the `@ag-ui/a2ui-middleware` teach the LLM the A2UI operation
> format; the model emits `createSurface` / `updateComponents` operations and
> the auto-mounted renderer paints them.

## The three use cases

| Use case | Ask | Renders (Basic catalog) |
|----------|-----|-------------------------|
| 1. Today's Summary card | "Give me today's summary" | `Card` + `Text` |
| 2. Plan for Today list | "Make me a plan for today" | `Card` + `Heading` + `Text` + `List` |
| 3. Button + interaction | "I need a breathing break" | `Card` + `Button` → confirmation `Card` |

## Where is the catalog?

The A2UI **Basic catalog** (`Text, Card, List, Button, Row, Column, Image, …`)
ships in `@copilotkit/a2ui-renderer` as `basicCatalog`. It has two halves, wired
on two sides — because the catalog's *renderers* are React components (client
only) while the agent only needs the catalog's *schema* (plain JSON):

- **Renderers → client** ([`app/providers.tsx`](app/providers.tsx)):
  `<CopilotKit a2ui={{ catalog: basicCatalog }}>`. This is how each component is
  drawn. Must be a Client Component (a catalog can't cross the server boundary).
- **Schema → server** ([`app/api/copilotkit/route.ts`](app/api/copilotkit/route.ts)):
  `a2ui: { schema: basicCatalogSchema }`. This tells the agent which components
  and props it may emit. The schema is generated from `basicCatalog` into
  [`app/api/copilotkit/basic-catalog-schema.ts`](app/api/copilotkit/basic-catalog-schema.ts)
  by [`scripts/gen-catalog-schema.mjs`](scripts/gen-catalog-schema.mjs) — we
  can't import `basicCatalog` in the route because it pulls client-only React
  into the server bundle.

> The provider auto-mounts the A2UI renderer when `/info` advertises A2UI. Do
> **not** also pass `renderActivityMessages` / `createA2UIMessageRenderer` — that
> double-mounts. To use your own components, build a catalog with `createCatalog`
> and pass it instead of `basicCatalog` (and regenerate the schema from it).

The agent is a `BuiltInAgent` (OpenAI `gpt-4o-mini`) prompted to render a Basic
catalog surface for each use case; the middleware handles the A2UI protocol.

> Reliability note: genuine A2UI relies on the **LLM emitting valid A2UI
> operations**, so it needs a working `OPENAI_API_KEY` and benefits from a
> capable model (e.g. bump to `openai/gpt-4o` if `gpt-4o-mini` is inconsistent).

## Run it

1. Add your OpenAI key to `.env.local`:

   ```
   OPENAI_API_KEY=sk-...
   ```

2. Install and start:

   ```bash
   npm install
   npm run dev
   ```

3. Open http://localhost:3000 and use the sidebar chat.

## Key files

- [`app/api/copilotkit/route.ts`](app/api/copilotkit/route.ts) — runtime with
  `a2ui: { schema }` + `BuiltInAgent` (OpenAI `gpt-4o-mini`) prompted to render surfaces.
- [`app/api/copilotkit/basic-catalog-schema.ts`](app/api/copilotkit/basic-catalog-schema.ts) —
  generated Basic catalog schema sent to the agent.
- [`scripts/gen-catalog-schema.mjs`](scripts/gen-catalog-schema.mjs) — regenerates that schema.
- [`app/providers.tsx`](app/providers.tsx) — client `<CopilotKit a2ui={{ catalog: basicCatalog }}>`.
- [`app/layout.tsx`](app/layout.tsx) — wraps the app in `<Providers>`.
- [`app/page.tsx`](app/page.tsx) — landing page + `<CopilotSidebar>`.
# google-a2ui-copilotkit-dynamic-ui
