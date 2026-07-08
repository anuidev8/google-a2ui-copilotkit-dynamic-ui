"use client";

// NOTE: import Zod 3 (aliased as "zod3"), NOT the app's Zod 4. @copilotkit/
// a2ui-renderer is pinned to Zod 3, and its runtime binder introspects Zod 3
// internals (`_def.typeName`, `instanceof ZodObject`). A Zod 4 schema fails that
// binding (props silently don't resolve — especially data bindings/actions) and
// also mismatches the createCatalog types. `zod3` matches the renderer exactly.
import { z } from "zod3";
import { createCatalog } from "@copilotkit/a2ui-renderer";

/**
 * Custom A2UI catalog = your own components + the Basic catalog merged in.
 *
 * How to read this file:
 *  - `definitions` is the clean, hand-editable "schema" — each component's props
 *    declared with Zod. Add/remove a prop here (and in the renderer) and that's
 *    the whole workflow. No accessibility/weight/data-binding boilerplate unless
 *    you add it — that verbosity only appears when a schema is auto-generated
 *    FROM the Basic catalog (see app/api/copilotkit/basic-catalog-schema.ts).
 *  - `renderers` is how each component draws (React). Keys must match the
 *    definitions (TypeScript enforces it).
 *  - `includeBasicCatalog: true` merges in Text/Card/Column/Row/Button/… so
 *    surfaces can mix our custom components with the Basic ones.
 *  - `catalogId` is set to the Basic catalog's id so the agent's existing
 *    surfaces (which declare that id in `createSurface`) resolve against THIS
 *    catalog, which is a superset.
 */
const BASIC_CATALOG_ID =
  "https://a2ui.org/specification/v0_9/basic_catalog.json";

export const catalog = createCatalog(
  {
    // ── Domain component: a guided breathing exercise ──────────────────────
    BreathingExercise: {
      description:
        "A guided breathing exercise card. Shows a paced pattern (inhale/hold/exhale seconds) and, if `eventName` is set, a Start button that dispatches that event back to the agent.",
      props: z.object({
        name: z.string(),
        inhale: z.number(),
        hold: z.number(),
        exhale: z.number(),
        cycles: z.number().optional(),
        eventName: z.string().optional(),
      }),
    },
  },
  {
    BreathingExercise: ({ props, dispatch }) => {
      const phases = [
        { label: "Inhale", secs: props.inhale },
        { label: "Hold", secs: props.hold },
        { label: "Exhale", secs: props.exhale },
      ];
      const eventName = props.eventName;
      return (
        <div
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            padding: 16,
            margin: "4px 0",
            background: "linear-gradient(180deg, #eef2ff, #ffffff)",
          }}
        >
          <div
            style={{
              fontWeight: 700,
              fontSize: 16,
              color: "#3730a3",
              marginBottom: 12,
            }}
          >
            {props.name}
          </div>

          <div
            style={{
              display: "flex",
              gap: 8,
              justifyContent: "space-between",
              marginBottom: props.cycles ? 8 : 12,
            }}
          >
            {phases.map((p) => (
              <div
                key={p.label}
                style={{
                  flex: 1,
                  textAlign: "center",
                  padding: "8px 4px",
                  background: "#fff",
                  borderRadius: 8,
                  border: "1px solid #e5e7eb",
                }}
              >
                <div
                  style={{ fontSize: 22, fontWeight: 700, color: "#4f46e5" }}
                >
                  {p.secs}s
                </div>
                <div style={{ fontSize: 12, color: "#6b7280" }}>{p.label}</div>
              </div>
            ))}
          </div>

          {props.cycles ? (
            <div style={{ fontSize: 12, color: "#6b7280", marginBottom: 12 }}>
              × {props.cycles} cycles
            </div>
          ) : null}

          {eventName ? (
            <button
              type="button"
              onClick={() => dispatch?.({ event: { name: eventName } })}
              style={{
                width: "100%",
                padding: "10px 16px",
                border: "none",
                borderRadius: 8,
                background: "#4f46e5",
                color: "#fff",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Start
            </button>
          ) : null}
        </div>
      );
    },
  },
  { includeBasicCatalog: true, catalogId: BASIC_CATALOG_ID },
);
