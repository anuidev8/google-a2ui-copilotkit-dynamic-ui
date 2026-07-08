# Plan Surface Widget

**Trigger:** "plan", "today", "task", "todo", "to-do"  
**Purpose:** Display structured daily action plan  
**Location:** `app/api/copilotkit/a2ui-agent.ts:188`

---

## Prompt for Compose

> Display a daily action plan for the user. Show 3-5 concrete, actionable steps organized as a simple list. Echo back what they asked for, then present the plan in a scannable format. Each item is a verb+object (e.g., "Review your tasks"), not vague advice. The plan flows logically through the day. Static list for now; can bind to real tasks later.

---

## Component Structure

```
Card
├── Column
│   ├── Text "Plan for Today" (h2)
│   ├── Text "You said: '[user input]'. Here's a simple plan:"
│   └── List
│       ├── Text "Review your tasks."
│       ├── Text "Focus on one deep work block."
│       └── Text "Take a 10-minute breathing break."
```

---

## Key Principles

- **Scannable:** One action per item, short & specific
- **Actionable:** Verb + object format ("Review", "Focus", "Take")
- **Grounded:** Echoes user's input to show the copilot listened
- **Concise:** 3–5 items max (don't overwhelm)

---

## Example Output

```
┌──────────────────────────────────────┐
│ 📋 Plan for Today                    │
├──────────────────────────────────────┤
│ You said: "Help me plan". Here's a   │
│ simple plan:                         │
│                                      │
│ • Review your tasks.                 │
│ • Focus on one deep work block.      │
│ • Take a 10-minute breathing break.  │
└──────────────────────────────────────┘
```
