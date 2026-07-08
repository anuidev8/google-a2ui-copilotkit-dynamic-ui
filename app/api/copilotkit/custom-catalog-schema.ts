// Server-side VALIDATION schema for our CUSTOM A2UI components — the plain-JSON
// counterpart of the client catalog's custom definitions (app/a2ui/catalog.tsx).
//
// Why this file exists: the runtime's `a2ui: { schema }` doubles as the A2UI
// middleware's validation catalog. A surface that emits a component whose name
// is NOT a key in that schema is rejected with `unknown_component` ("Component
// type 'X' is not in the catalog") → the surface never paints (it loops
// "Retrying generation…" then fails). The generated basic-catalog-schema.ts
// only covers the Basic catalog, so every CUSTOM component must be added here
// and merged into the runtime schema (see [[../[[...slug]]/route.ts]]).
//
// The client catalog (Zod 3) is the source of truth for props/rendering; this
// is only what the SERVER validates, so it stays deliberately loose — the
// validator (validateA2UIComponents, validateBindings:false) just checks that
// the component name is known and that any top-level `required` props exist.

// Keep in sync with app/a2ui/catalog.tsx → BreathingExercise props.
export const customCatalogComponents: Record<string, Record<string, unknown>> = {
  BreathingExercise: {
    type: "object",
    properties: {
      component: { const: "BreathingExercise" },
      name: { type: "string", description: "Label for the exercise." },
      inhale: { type: "number", description: "Inhale seconds." },
      hold: { type: "number", description: "Hold seconds." },
      exhale: { type: "number", description: "Exhale seconds." },
      cycles: { type: "number", description: "How many cycles (optional)." },
      eventName: {
        type: "string",
        description:
          "If set, renders a Start button dispatching this event back to the agent.",
      },
    },
    // Only the props the agent always emits — keeps validation from rejecting
    // an otherwise-valid surface. Optional props (cycles, eventName) omitted.
    required: ["component", "name", "inhale", "hold", "exhale"],
  },
};
