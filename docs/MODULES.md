# Functions

Everything JARVIS does lives in one page and one engine.

## Engine — always on
- Daily learning (`learn.json` → `knowledge/`), hourly jobs (`jobs.json` → `results/`),
  tool inventory (`drive/JARVIS-Library/tools/`), health pings.
- Status: live via GitHub Actions + Render.

## Page (`app/`)
| Function | What it does | Data |
|----------|--------------|------|
| Console (chat) | Type or speak; every function routes here | `localStorage` |
| Voice | Real-time speech, streaming answers, free providers | settings |
| Vision | Face ID, emotion, look with camera | on-device |
| Hands | Point, pinch, hold — cursor and click control | camera |
| Memory / tools | Committed tool calls, stored memories and tasks | `localStorage` |
| Learning | Daily briefing, insights, self-written skills | `knowledge/` |
| Mind · Recall | Save notes, search them, forget them | `localStorage` |
| Mind · Links | Keep one list of outward links | `localStorage` |
| Mind · Create | Product photo → director brief, copy in one tap | browser file |
| HUD | Clock, weather, person, mood, brain, tasks | live |

## Shells (`shells/`)
- **Desktop** — Electron wrapper + local bridge (`shells/desktop`).
- **Android** — Capacitor wrapper (`shells/android`).
- **Face vault** — optional cloud backend for face data (`shells/face-vault`).

## Next steps
1. Fetch the real `knowledge/latest.json` into the Learning panel.
2. Let Mind write through the core's memory/tools so notes join the same brain.
3. Report phone-body results back into `results/` and `knowledge/`.
