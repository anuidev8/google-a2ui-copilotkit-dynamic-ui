import { EventType, type BaseEvent, type RunAgentInput } from "@ag-ui/core";

/**
 * Deterministic A2UI agent — the real, no-LLM equivalent of the "fake"
 * `respond(input)` handler from the talk brief.
 *
 * How real A2UI works under the hood: when `a2ui: {}` is set on the runtime,
 * the A2UI middleware gives the agent a `render_a2ui` tool. To render a surface
 * the agent calls that tool with `{ a2ui_json: [ ...operations... ] }` (the
 * v0.9 protocol: createSurface + updateComponents). The middleware turns those
 * operations into an `a2ui-surface` activity, and the client renderer paints it
 * using the Basic catalog (Card, Text, List, Button, Column, …).
 *
 * Instead of an LLM emitting that tool call, this factory emits it directly
 * from the user's text — deterministic and key-free, ideal for a live demo.
 */

const CATALOG_ID = "https://a2ui.org/specification/v0_9/basic_catalog.json";
const SCHEDULE_BREAK_ACTION = "schedule_break";
const START_BREATHING_ACTION = "start_breathing";

// One A2UI operation message (v0.9). Loose typing — the shape is the documented
// protocol, validated by the middleware, not by our TS types.
type A2UIOp = Record<string, unknown>;

function createSurface(surfaceId: string): A2UIOp {
  return { version: "v0.9", createSurface: { surfaceId, catalogId: CATALOG_ID } };
}

function updateComponents(surfaceId: string, components: A2UIOp[]): A2UIOp {
  return { version: "v0.9", updateComponents: { surfaceId, components } };
}

// Sets the surface's data model. `path: "/"` replaces the root object, so
// bindings like `{ path: "/name" }` in the component tree read from it. This is
// where the composer's bottom `default` data panel goes.
function updateDataModel(surfaceId: string, value: Record<string, unknown>): A2UIOp {
  return { version: "v0.9", updateDataModel: { surfaceId, path: "/", value } };
}

// ── Use case 1 — "Today's Summary" Card ─────────────────────────────────────
function summarySurface(userText: string): A2UIOp[] {
  const id = "summary-surface";
  return [
    createSurface(id),
    updateComponents(id, [
      {
        "id": "root",
        "component": "Card",
        "child": "main-column"
      },
      {
        "id": "main-column",
        "component": "Column",
        "children": [
          "header-row",
          "summary-text",
          "divider",
          "stats-row"
        ]
      },
      {
        "id": "header-row",
        "component": "Row",
        "children": [
          "icon-self-improvement",
          "header-text"
        ],
        "align": "center"
      },
      {
        "id": "icon-self-improvement",
        "component": "Icon",
        "name": "self_improvement"
      },
      {
        "id": "header-text",
        "component": "Text",
        "text": "Today's summary",
        "variant": "h2"
      },
      {
        "id": "summary-text",
        "component": "Text",
        "text": {
          "path": "/summary"
        },
        "variant": "body"
      },
      {
        "id": "divider",
        "component": "Divider",
        "axis": "horizontal"
      },
      {
        "id": "stats-row",
        "component": "Row",
        "children": [
          "stat-sessions",
          "stat-minutes",
          "stat-streak"
        ],
        "justify": "spaceAround"
      },
      {
        "id": "stat-sessions",
        "component": "Column",
        "children": [
          "sessions-number",
          "sessions-label"
        ],
        "align": "center"
      },
      {
        "id": "sessions-number",
        "component": "Text",
        "text": {
          "path": "/sessions"
        },
        "variant": "h3"
      },
      {
        "id": "sessions-label",
        "component": "Text",
        "text": "Sessions",
        "variant": "caption"
      },
      {
        "id": "stat-minutes",
        "component": "Column",
        "children": [
          "minutes-number",
          "minutes-label"
        ],
        "align": "center"
      },
      {
        "id": "minutes-number",
        "component": "Text",
        "text": {
          "path": "/minutes"
        },
        "variant": "h3"
      },
      {
        "id": "minutes-label",
        "component": "Text",
        "text": "Minutes",
        "variant": "caption"
      },
      {
        "id": "stat-streak",
        "component": "Column",
        "children": [
          "streak-number",
          "streak-label"
        ],
        "align": "center"
      },
      {
        "id": "streak-number",
        "component": "Text",
        "text": {
          "path": "/streak"
        },
        "variant": "h3"
      },
      {
        "id": "streak-label",
        "component": "Text",
        "text": "Streak",
        "variant": "caption"
      }
    ]),
    // ⬇️ The data model. The bindings above ({ path: "/summary" }, "/sessions",
    // "/minutes", "/streak") read their values from HERE. The user's text goes
    // into `summary`. Swap the stat values for real data (API/state) later.
    updateDataModel(id, {
      summary: `You asked: "${userText}". You're on track — one breathing session done, two to go.`,
      sessions: "1",
      minutes: "12",
      streak: "5d",
    }),
  ];
}

// ── Use case 2 — "Plan for Today" List ──────────────────────────────────────
function planSurface(userText: string): A2UIOp[] {
  const id = "plan-surface";
  const items = [
    "Review your tasks.",
    "Focus on one deep work block.",
    "Take a 10-minute breathing break.",
  ];
  return [
    createSurface(id),
    updateComponents(id, [
      { id: "root", component: "Card", child: "col" },
      { id: "col", component: "Column", children: ["heading", "intro", "list"] },
      { id: "heading", component: "Text", text: "Plan for Today", variant: "h2" },
      {
        id: "intro",
        component: "Text",
        text: `You said: "${userText}". Here's a simple plan my frirend:`,
      },
      { id: "list", component: "List", children: items.map((_, i) => `item-${i}`) },
      ...items.map((text, i) => ({ id: `item-${i}`, component: "Text", text })),
    ]),
  ];
}

// ── Use case 3 — Card + Button (action goes back to the agent) ──────────────
function breakSurface(): A2UIOp[] {
  const id = "cta-surface";
  return [
    createSurface(id),
    updateComponents(id, [
      { id: "root", component: "Card", child: "col" },
      { id: "col", component: "Column", children: ["title", "body", "btn"] },
      { id: "title", component: "Text", text: "Try a breathing break", variant: "h3" },
      {
        id: "body",
        component: "Text",
        text: "Click the button to schedule a 5-minute break.",
      },
      {
        id: "btn",
        component: "Button",
        variant: "primary",
        child: "btn-label",
        action: { event: { name: SCHEDULE_BREAK_ACTION } },
      },
      { id: "btn-label", component: "Text", text: "Schedule break" },
    ]),
  ];
}

// Confirmation rendered after the user clicks "Schedule break".
function breakScheduledSurface(): A2UIOp[] {
  const id = "cta-surface";
  return [
    // Surface already exists — update it in place (no createSurface re-emit).
    updateComponents(id, [
      { id: "root", component: "Card", child: "col" },
      { id: "col", component: "Column", children: ["title", "body"] },
      { id: "title", component: "Text", text: "Break scheduled ✅", variant: "h3" },
      {
        id: "body",
        component: "Text",
        text: "Your 5-minute breathing break is scheduled for 3:00 PM. Breathe easy.",
      },
    ]),
  ];
}

// ── Use case 4 — CUSTOM catalog: a guided BreathingExercise ─────────────────
// Mixes Basic components (Card, Column, Text) with our custom `BreathingExercise`
// (app/a2ui/catalog.tsx). Its Start button dispatches START_BREATHING_ACTION back
// to the agent — the same round-trip pattern as the Basic Button above.
function breathingExerciseSurface(): A2UIOp[] {
  const id = "breath-surface";
  return [
    createSurface(id),
    updateComponents(id, [
      { id: "root", component: "Card", child: "col" },
      { id: "col", component: "Column", children: ["intro", "exercise"] },
      {
        id: "intro",
        component: "Text",
        text: "Let's slow down. Follow this box-breathing pattern:",
      },
      {
        id: "exercise",
        component: "BreathingExercise",
        name: "Box Breathing",
        inhale: 4,
        hold: 4,
        exhale: 4,
        cycles: 5,
        eventName: START_BREATHING_ACTION,
      },
    ]),
  ];
}

// Confirmation rendered after the user clicks "Start" on the exercise.
function breathingStartedSurface(): A2UIOp[] {
  const id = "breath-surface";
  return [
    updateComponents(id, [
      { id: "root", component: "Card", child: "col" },
      { id: "col", component: "Column", children: ["title", "body"] },
      { id: "title", component: "Text", text: "Breathing session started 🌬️", variant: "h3" },
      {
        id: "body",
        component: "Text",
        text: "Inhale for 4, hold for 4, exhale for 4. Follow the pace above — five gentle cycles. You've got this.",
      },
    ]),
  ];
}



/** Pick the right surface from the conversation, mirroring `respond(input)`. */
function buildOperations(input: RunAgentInput): A2UIOp[] {
  const messages = input.messages ?? [];
  const last = messages[messages.length - 1];
  const userText =
    last && typeof (last as { content?: unknown }).content === "string"
      ? ((last as { content: string }).content as string)
      : "";

  // Did the user just click the "Schedule break" button? The A2UI middleware
  // injects that interaction into the message history.
  const transcript = JSON.stringify(messages);
  if (transcript.includes(START_BREATHING_ACTION)) return breathingStartedSurface();
  if (transcript.includes(SCHEDULE_BREAK_ACTION)) return breakScheduledSurface();

  const t = userText.toLowerCase();
  // Custom-component surface — checked before the generic "break" CTA. Triggered
  // by "exercise"/"box breathing"/"breathe"/"4-7-8", not bare "break".
  if (/exercise|box breathing|breathe|4-7-8|478/.test(t)) return breathingExerciseSurface();
  if (/break|breath|relax|calm/.test(t)) return breakSurface();
  if (/plan|today|task|todo|to-do/.test(t)) return planSurface(userText);
  if (/summary|recap|summarize|overview/.test(t)) return summarySurface(userText);

  // Default: a gentle summary card.
  return summarySurface(userText || "Hello");
}

/**
 * Convert our v0.9 operations array into the STRUCTURED `render_a2ui` tool args
 * the A2UI middleware actually parses: `{ surfaceId, components, data }`.
 *
 * Why: `@ag-ui/a2ui-middleware`'s `render_a2ui` tool schema is flat structured
 * params (surfaceId + a flat `components` array whose root has id "root" + an
 * optional `data` model). Its streaming parser only reads `surfaceId`/
 * `components` at the TOP LEVEL of the tool args. A `{ a2ui_json: [...] }`
 * envelope (raw createSurface/updateComponents/updateDataModel operations)
 * nests those keys, so the parser never finds them → the surface never paints
 * and the client is stuck on "Building interface". We keep the operation
 * builders (they read cleanly) and flatten them here at emit time:
 *   • surfaceId  ← from createSurface / any op's surfaceId
 *   • components ← concatenated from every updateComponents op
 *   • data       ← updateDataModel's root ("/") value, if any
 */
function operationsToRenderArgs(operations: A2UIOp[]): {
  surfaceId: string;
  components: A2UIOp[];
  data?: Record<string, unknown>;
} {
  let surfaceId = "";
  const components: A2UIOp[] = [];
  let data: Record<string, unknown> | undefined;

  for (const op of operations) {
    const create = op.createSurface as { surfaceId?: string } | undefined;
    const update = op.updateComponents as
      | { surfaceId?: string; components?: A2UIOp[] }
      | undefined;
    const model = op.updateDataModel as
      | { surfaceId?: string; path?: string; value?: Record<string, unknown> }
      | undefined;

    surfaceId ||= create?.surfaceId ?? update?.surfaceId ?? model?.surfaceId ?? "";
    if (update?.components) components.push(...update.components);
    if (model && (model.path ?? "/") === "/" && model.value) data = model.value;
  }

  return data ? { surfaceId, components, data } : { surfaceId, components };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// How the args are streamed to the client. The A2UI middleware re-emits the
// "Building interface" skeleton every ~20 progress tokens (≈80 args chars), and
// that skeleton advances through 4 phases by token count (<50, <200, <400, ≥400)
// — so it visibly builds up piece by piece AS the args arrive. Emitting the
// whole args in one delta skips straight to the end, so we chunk it and pace the
// deltas. Purely an emission concern: buildOperations/surfaces are untouched.
const STREAM_CHUNK_CHARS = 48;
const STREAM_CHUNK_DELAY_MS = 45;

/**
 * Custom factory for `new BuiltInAgent({ type: "custom", factory })`.
 * Emits the AG-UI event sequence for a single `render_a2ui` tool call.
 */
export async function* a2uiAgentFactory(ctx: {
  input: RunAgentInput;
}): AsyncGenerator<BaseEvent> {
  const { runId } = ctx.input;
  const operations = buildOperations(ctx.input);
  const toolCallId = `a2ui-${runId}`;

  // NOTE: a `custom` BuiltInAgent factory must emit ONLY the "middle" of the
  // run — the tool call. The runtime's `runFactory` already emits RUN_STARTED
  // before this generator and RUN_FINISHED after it (BuiltInAgent "handles
  // lifecycle only" in factory mode). Emitting RUN_STARTED/RUN_FINISHED here
  // too produces a second RUN_STARTED inside an active run, which the AG-UI
  // event verifier rejects with INCOMPLETE_STREAM / RUN_ERROR:
  //   "Cannot send 'RUN_STARTED' while a run is still active."

  yield {
    type: EventType.TOOL_CALL_START,
    toolCallId,
    toolCallName: "render_a2ui",
  } as BaseEvent;

  // Stream the args in paced chunks so the client's A2UI skeleton animates
  // through its build-up phases before the surface paints. The middleware
  // accumulates deltas (`args += delta`), so splitting at arbitrary character
  // boundaries is safe.
  const args = JSON.stringify(operationsToRenderArgs(operations));
  for (let i = 0; i < args.length; i += STREAM_CHUNK_CHARS) {
    yield {
      type: EventType.TOOL_CALL_ARGS,
      toolCallId,
      delta: args.slice(i, i + STREAM_CHUNK_CHARS),
    } as BaseEvent;
    if (i + STREAM_CHUNK_CHARS < args.length) await sleep(STREAM_CHUNK_DELAY_MS);
  }

  yield { type: EventType.TOOL_CALL_END, toolCallId } as BaseEvent;
}
