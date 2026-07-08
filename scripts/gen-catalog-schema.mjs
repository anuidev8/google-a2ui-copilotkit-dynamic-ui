// Regenerates app/api/copilotkit/basic-catalog-schema.ts from the A2UI Basic
// catalog. Run from the project root:  node scripts/gen-catalog-schema.mjs
//
// We extract the schema here (Node) rather than importing basicCatalog in the
// route handler, because basicCatalog pulls in client-only React (createContext)
// and breaks the server build. The schema itself is plain JSON and server-safe.
import { writeFileSync } from "node:fs";
import { basicCatalog, extractCatalogComponentSchemas } from "@copilotkit/a2ui-renderer";

// Components exposed to the agent schema (`a2ui: { schema }` on the runtime).
//
// IMPORTANT: this schema is NOT just "what the LLM is told it may use". The
// A2UI middleware also uses it as its VALIDATION catalog: when a surface's
// components close, it runs validateA2UIComponents(components, catalog=schema).
// Any component NOT in the schema fails validation → the middleware never sets
// the surface schema → it never emits the `a2ui_operations` paint activity →
// the surface is stuck on "Building interface" forever (it goes to "retrying",
// not "rendered"). So the schema MUST include every component any surface can
// emit (Column, Row, List, Divider, Icon, Button, … — not just Card/Text).
//
// `null` emits the full Basic catalog (the safe default). Only set an allow
// list if you are certain every surface restricts itself to those components.
const COMPONENT_ALLOW_LIST = null;

const full = extractCatalogComponentSchemas(basicCatalog);
const schema = COMPONENT_ALLOW_LIST
  ? {
      ...full,
      components: Object.fromEntries(
        Object.entries(full.components).filter(([name]) =>
          COMPONENT_ALLOW_LIST.includes(name),
        ),
      ),
    }
  : full;

const out = `// AUTO-GENERATED from @copilotkit/a2ui-renderer's basicCatalog via
// extractCatalogComponentSchemas(). This is the A2UI Basic catalog *schema*
// (component names + prop JSON Schemas) handed to the agent so it knows what it
// may render. Regenerate with: node scripts/gen-catalog-schema.mjs
// Components: ${Object.keys(schema.components).join(", ")}
import type { A2UIInlineCatalogSchema } from "@ag-ui/a2ui-middleware";

export const basicCatalogSchema = ${JSON.stringify(schema, null, 2)} as const satisfies A2UIInlineCatalogSchema;
`;

writeFileSync(new URL("../app/api/copilotkit/basic-catalog-schema.ts", import.meta.url), out);
console.log("Wrote app/api/copilotkit/basic-catalog-schema.ts");
console.log("Components:", Object.keys(schema.components).join(", "));
