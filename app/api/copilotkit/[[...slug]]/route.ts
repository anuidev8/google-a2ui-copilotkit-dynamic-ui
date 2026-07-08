// Next.js App Router + Hono MULTI-ROUTE endpoint for CopilotKit.
//
// Why the catch-all + Hono handler (instead of `copilotRuntimeNextJSAppRouter
// Endpoint`): that helper is hard-wired to SINGLE-ROUTE mode — it only answers
// `POST /api/copilotkit` and returns 405 for everything else. The AG-UI
// Inspector connects to `GET /api/copilotkit/cpk-debug-events` (an SSE stream),
// which only exists in MULTI-ROUTE mode. `createCopilotHonoHandler` defaults to
// multi-route and mounts every sub-route (agent run, /info, /cpk-debug-events,
// thread ops). The optional catch-all `[[...slug]]` lets Next.js forward both
// the base path and every sub-path to this one handler.
import {
  CopilotRuntime,
  BuiltInAgent,
  createCopilotHonoHandler,
} from "@copilotkit/runtime/v2";
import { handle } from "hono/vercel";
import { basicCatalogSchema } from "../basic-catalog-schema";
import { customCatalogComponents } from "../custom-catalog-schema";
import { a2uiAgentFactory } from "../a2ui-agent";

// The runtime's `a2ui.schema` doubles as the A2UI middleware's VALIDATION
// catalog: any component a surface emits whose name isn't a key here is rejected
// as `unknown_component` and the surface never paints. basicCatalogSchema covers
// the Basic catalog; merge in our CUSTOM components (BreathingExercise, …) so
// surfaces that mix them validate. Mirrors the client catalog (app/a2ui/
// catalog.tsx), which merges the same custom components for rendering.
const a2uiSchema = {
  ...basicCatalogSchema,
  components: { ...basicCatalogSchema.components, ...customCatalogComponents },
};

// Deterministic A2UI agent (no LLM, no API key). It reads the user's message
// and emits a `render_a2ui` tool call whose `a2ui_json` operations build a
// surface from the Basic catalog. The A2UI middleware (enabled by `a2ui`
// below) paints it. See ../a2ui-agent.ts for the surface definitions.
const agent = new BuiltInAgent({
  type: "custom",
  factory: a2uiAgentFactory,
});

const runtime = new CopilotRuntime({
  agents: { default: agent },
  // Enable A2UI and hand it the Basic catalog schema (generated from
  // @copilotkit/a2ui-renderer — see ../basic-catalog-schema.ts).
  a2ui: { schema: a2uiSchema },
});

const app = createCopilotHonoHandler({
  runtime,
  basePath: "/api/copilotkit",
  // mode defaults to "multi-route" — required for the /cpk-debug-events stream.
});

// POST drives agent runs; GET serves /info and the /cpk-debug-events SSE stream
// the Inspector reads. PATCH/DELETE back thread ops (harmless until threads are
// enabled). OPTIONS covers CORS preflight for the cross-origin Inspector.
export const GET = handle(app);
export const POST = handle(app);
export const PATCH = handle(app);
export const DELETE = handle(app);
export const OPTIONS = handle(app);
