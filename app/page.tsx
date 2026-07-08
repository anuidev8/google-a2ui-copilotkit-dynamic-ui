"use client";

import { CopilotSidebar } from "@copilotkit/react-core/v2";
import { DashboardSurface } from "./a2ui/dashboard-surface";

const prompts = [
  { label: "Today's summary", text: "Give me today's summary." },
  { label: "Plan for today", text: "Make me a simple plan for today." },
  { label: "Breathing break", text: "I need a breathing break." },
  { label: "Breathing exercise", text: "Guide me through a breathing exercise." },
  { label: "Profile widget", text: "Show me a profile card." },
];

export default function Page() {
  return (
    <div className="app-gradient flex min-h-screen flex-1">
      {/* flex flex-col makes this column's OWN box the centering frame for the
          widget dock below — it already excludes the sidebar, which is a flex
          sibling, so "centered" means centered in the dashboard, not the page. */}
      <main className="flex flex-1 flex-col items-center px-6 py-12">
        <div className="w-full max-w-2xl text-center">
          <span className="rounded-full bg-black/[0.04] px-3 py-1 text-[13px] font-medium text-black/60 ring-1 ring-black/[0.06] dark:bg-white/[0.08] dark:text-white/60 dark:ring-white/[0.08]">
            CopilotKit · A2UI generative UI
          </span>
          <h1 className="font-apple mt-5 text-5xl font-semibold tracking-tight text-black dark:text-white">
            Today&apos;s Assistant
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[17px] leading-relaxed text-black/55 dark:text-white/55">
            Ask the copilot in the sidebar. The agent answers by rendering cards
            built from a small &ldquo;Basic catalog&rdquo; of components — a
            summary card, a plan list, or an interactive breathing-break button.
          </p>

          <div className="mt-10">
            <p className="font-apple text-[13px] font-semibold text-black/40 dark:text-white/40">
              Try asking
            </p>
            <ul className="mt-3 flex flex-wrap justify-center gap-2.5">
              {prompts.map((p) => (
                <li
                  key={p.label}
                  title={p.text}
                  className="rounded-2xl border border-black/[0.06] bg-white/80 px-4 py-2.5 text-[14px] font-medium text-black/80 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_20px_-8px_rgba(0,0,0,0.08)] backdrop-blur-xl dark:border-white/[0.08] dark:bg-white/[0.06] dark:text-white/80"
                >
                  {p.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Same generative surface the agent renders in chat, mirrored here via
            CopilotKit shared agent state. `mt-auto` pins it to the bottom of
            this column and centers it horizontally within it — see
            app/a2ui/dashboard-surface.tsx. */}
        <div className="mt-auto flex w-full justify-center pt-16 pb-6">
          <DashboardSurface />
        </div>
      </main>

      <CopilotSidebar
        defaultOpen
        labels={{
          modalHeaderTitle: "A2UI Copilot",
          welcomeMessageText:
            "Hi! Ask me for today's summary, a plan, or a breathing break.",
          chatInputPlaceholder: "Ask me anything…",
        }}
      />
    </div>
  );
}
