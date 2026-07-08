"use client";

import * as React from "react";
import { CopilotKit } from "@copilotkit/react-core/v2";
import { catalog } from "./a2ui/catalog";

/**
 * Client-side CopilotKit provider with A2UI enabled.
 *
 * `a2ui.catalog` is the A2UI component catalog (the *renderers* — how each
 * component is drawn). Here it's our CUSTOM catalog (see app/a2ui/catalog.tsx):
 * the domain component `BreathingExercise` plus the full Basic catalog merged
 * in via `includeBasicCatalog`, so surfaces can mix both. It must be wired in a
 * Client Component because a catalog holds React components and can't cross the
 * server→client boundary as a prop.
 *
 * `includeSchema` defaults to true, so the catalog's component schemas are also
 * sent to the agent as context — though the server runtime's `a2ui.schema`
 * (see app/api/copilotkit/[[...slug]]/route.ts) is the authoritative source.
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // `useSingleEndpoint={false}` forces REST / MULTI-ROUTE transport. The
    // legacy `CopilotKit` component defaults `useSingleEndpoint ?? true`, which
    // pins the client to SINGLE-ROUTE mode: it POSTs a `{method:"info"}`
    // envelope to the base `/api/copilotkit` and never calls `GET /info`. Our
    // server (createCopilotHonoHandler, multi-route) doesn't serve that base
    // POST, so it 404s ("Runtime info request failed with status 404" →
    // "Agent default not found"). `false` maps to "rest": GET /info +
    // POST /agent/default/run — the paths the multi-route handler actually
    // serves. See app/api/copilotkit/[[...slug]]/route.ts.
    <CopilotKit runtimeUrl="/api/copilotkit" useSingleEndpoint={false} a2ui={{ catalog }}>
      {children}
    </CopilotKit>
  );
}
