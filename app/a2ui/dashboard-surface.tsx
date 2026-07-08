"use client";

import * as React from "react";
import {
  A2UIProvider,
  A2UIRenderer,
  initializeDefaultCatalog,
  injectStyles,
  useA2UIActions,
  viewerTheme,
} from "@copilotkit/a2ui-renderer";
import {
  useAgent,
  UseAgentUpdate,
  useCopilotKit,
} from "@copilotkit/react-core/v2";
import { catalog } from "./catalog";

/**
 * DashboardSurface — mirrors the SAME generative A2UI surface the agent renders
 * in the chat sidebar into a floating dock at the bottom-center of the dashboard.
 *
 * Nothing in the agent, the catalog, or the runtime changes. The bridge is
 * CopilotKit's shared agent state: `useAgent()` exposes the live AG-UI message
 * history, we read the latest `render_a2ui` tool call out of it (the flat
 * `{ surfaceId, components, data }` our deterministic agent emits — see
 * app/api/copilotkit/a2ui-agent.ts → operationsToRenderArgs), invert it back to
 * the v0.9 operations the renderer consumes, and paint it with a second, local
 * `A2UIProvider`.
 *
 * We deliberately mount our OWN A2UIProvider here: CopilotKit's built-in A2UI
 * renderer creates a fresh provider PER chat message (createA2UIMessageRenderer
 * → ReactSurfaceHost), so its surface store is not globally shared — the only
 * shared thing is the agent message stream, which is exactly what we read.
 *
 * Button actions (Schedule break / Start breathing) are bridged back to the
 * agent with the identical pattern the chat uses: stash the action on
 * `a2uiAction` properties, re-run the agent, then clear it.
 */

const CATALOG_ID = "https://a2ui.org/specification/v0_9/basic_catalog.json";

// One-time A2UI bootstrap — mirror of the chat renderer's `ensureInitialized`
// (register the default catalog + inject the renderer's stylesheet once).
let initialized = false;
function ensureA2UIInitialized() {
  if (initialized) return;
  initializeDefaultCatalog();
  injectStyles();
  initialized = true;
}

type RenderArgs = {
  surfaceId?: string;
  components?: Array<Record<string, unknown>>;
  data?: Record<string, unknown>;
};

type A2UIOp = Record<string, unknown>;

/**
 * Inverse of the agent's `operationsToRenderArgs`: turn the flat structured
 * `render_a2ui` args back into the v0.9 operations the renderer's
 * `processMessages` expects (createSurface + updateComponents + updateDataModel).
 */
function argsToOperations(args: RenderArgs): {
  surfaceId: string;
  operations: A2UIOp[];
} {
  const surfaceId = args.surfaceId || "";
  const operations: A2UIOp[] = [
    { version: "v0.9", createSurface: { surfaceId, catalogId: CATALOG_ID } },
    {
      version: "v0.9",
      updateComponents: { surfaceId, components: args.components ?? [] },
    },
  ];
  if (args.data) {
    operations.push({
      version: "v0.9",
      updateDataModel: { surfaceId, path: "/", value: args.data },
    });
  }
  return { surfaceId, operations };
}

/**
 * Read the latest COMPLETE `render_a2ui` tool call from the shared agent
 * message history. `key` is the raw args string — a stable identity so callers
 * can dedupe/skip re-processing. Returns `null` while args are still streaming
 * (partial JSON) so the previously-rendered surface stays put.
 */
function useLatestRenderArgs(
  messages: ReadonlyArray<unknown>,
): { key: string; args: RenderArgs } | null {
  return React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i] as {
        toolCalls?: Array<{ function?: { name?: string; arguments?: string } }>;
      };
      const call = m?.toolCalls?.find((c) => c?.function?.name === "render_a2ui");
      if (!call?.function?.arguments) continue;
      try {
        return {
          key: call.function.arguments,
          args: JSON.parse(call.function.arguments) as RenderArgs,
        };
      } catch {
        return null; // still streaming — keep showing the previous surface
      }
    }
    return null;
  }, [messages]);
}

/** Pushes operations into the local provider's store (mirror of the chat's
 *  SurfaceMessageProcessor). Must live under an A2UIProvider. */
function SurfaceProcessor({
  surfaceId,
  operations,
}: {
  surfaceId: string;
  operations: A2UIOp[];
}) {
  const { processMessages, getSurface } = useA2UIActions();
  const lastHash = React.useRef("");
  React.useEffect(() => {
    const hash = JSON.stringify(operations);
    if (hash === lastHash.current) return;
    lastHash.current = hash;
    // If the surface already exists, drop the createSurface op so we update in
    // place instead of recreating it.
    processMessages(
      getSurface(surfaceId)
        ? operations.filter((op) => !op.createSurface)
        : operations,
    );
  }, [processMessages, getSurface, surfaceId, operations]);
  return null;
}

export function DashboardSurface() {
  ensureA2UIInitialized();

  const { copilotkit } = useCopilotKit();
  const { agent } = useAgent({ updates: [UseAgentUpdate.OnMessagesChanged] });
  const messages = agent.messages ?? [];

  const latest = useLatestRenderArgs(messages);

  // Hold the last good surface so streaming/partial updates never blank it out.
  // React's sanctioned "adjust state during render" pattern: guarded by the key
  // so it only ratchets forward to a newer complete surface — no effect, no
  // render cascade (https://react.dev/reference/react/useState#storing-information-from-previous-renders).
  const [active, setActive] = React.useState<{
    key: string;
    args: RenderArgs;
  } | null>(null);
  if (latest && latest.key !== active?.key) {
    setActive(latest);
  }

  // Bridge surface actions back to the agent — identical to the chat's
  // ReactSurfaceHost onAction (stash on a2uiAction properties, re-run, clear).
  const onAction = React.useCallback(
    async (message: unknown) => {
      if (!agent) return;
      try {
        copilotkit.setProperties({
          ...copilotkit.properties,
          a2uiAction: message,
        });
        await copilotkit.runAgent({ agent });
      } finally {
        if (copilotkit.properties) {
          const rest = { ...(copilotkit.properties as Record<string, unknown>) };
          delete rest.a2uiAction;
          copilotkit.setProperties(rest);
        }
      }
    },
    [agent, copilotkit],
  );

  const surface = React.useMemo(
    () => (active ? argsToOperations(active.args) : null),
    [active],
  );

  return (
    <section
      aria-label="Dashboard generative surface"
      className="font-apple relative w-full max-w-md overflow-hidden rounded-[28px] border border-black/[0.06] bg-white/75 p-5 shadow-[0_1px_1px_rgba(0,0,0,0.04),0_20px_40px_-12px_rgba(0,0,0,0.18)] backdrop-blur-2xl dark:border-white/[0.08] dark:bg-white/[0.06] dark:shadow-[0_1px_1px_rgba(0,0,0,0.3),0_20px_40px_-12px_rgba(0,0,0,0.6)]"
    >
      {/* Widget header — app-icon-style badge + title, Apple widget convention. */}
      <div className="relative mb-4 flex items-center gap-2.5">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-[10px] text-[13px] text-white shadow-sm"
          style={{ background: "linear-gradient(135deg, #3b82f6, #4f46e5)" }}
          aria-hidden
        >
          ✦
        </span>
        <div className="flex flex-col leading-tight">
          <p className="text-[13px] font-semibold text-black/80 dark:text-white/85">
            Live Surface
          </p>
          <p className="text-[11px] text-black/40 dark:text-white/40">
            Synced from chat
          </p>
        </div>
        <span className="ml-auto flex h-2 w-2 rounded-full bg-emerald-500" />
      </div>

      <div className="relative max-h-[60vh] overflow-y-auto">
        {surface ? (
          <A2UIProvider onAction={onAction} theme={viewerTheme} catalog={catalog}>
            <SurfaceProcessor
              surfaceId={surface.surfaceId}
              operations={surface.operations}
            />
            <A2UIRenderer surfaceId={surface.surfaceId} />
          </A2UIProvider>
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-black/[0.08] py-10 text-center dark:border-white/[0.1]">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-black/[0.04] text-xl dark:bg-white/[0.06]">
              💬
            </span>
            <p className="max-w-xs text-[13px] text-black/45 dark:text-white/45">
              Ask the copilot something — your card will appear here.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
