# A2UI Widgets Documentation

Quick reference for A2UI surfaces in the copilot agent.

## Widgets

| Widget | Trigger | File | Purpose |
|--------|---------|------|---------|
| **Plan** | "plan", "today", "task" | [plan-surface.md](./widgets/plan-surface.md) | Daily action plan |
| **Summary** | "summary", "recap", "overview" | [summary-surface.md](./widgets/summary-surface.md) | Progress recap + stats |
| **Break** | "break", "breath", "relax" | [break-surface.md](./widgets/break-surface.md) | 5-min break CTA |
| **Exercise** | "exercise", "breathe", "4-7-8" | breathing-exercise-surface.md | Guided breathing |

---

## Quick Start

1. Pick widget from table above
2. Open `.md` file for prompt description
3. Copy the component structure
4. Compose in A2UI editor

---

## Source
`app/api/copilotkit/a2ui-agent.ts` — all surface builders start at line 42+
