# Architecture

Two parts survive the merge: the **engine** (an autonomous cloud loop) and the **page** (one
core JARVIS where every function is mixed).

```
   learn.json ──▶ scripts/learn.py ──▶ knowledge/latest.json
   jobs.json  ──▶ scripts/due.py   ──▶ results/*.txt
   drive/JARVIS-Library/tools/*.json ◀──── tool inventory

                         ┌─────────────────────────────┐
                         │           app/              │
                         │ voice · vision · hands      │
                         │ memory · tools · learning   │
                         │ Mind: notes · links · briefs│
                         └─────────────────────────────┘
                    shells/desktop · shells/android · shells/face-vault
```

## Engine

| Piece | Pathway | Written by | Consumed by |
|-------|---------|------------|-------------|
| Topics | `learn.json` | owner | `scripts/learn.py` |
| Knowledge | `knowledge/latest.json` + dated copies | `scripts/learn.py` | page / owner |
| Jobs | `jobs.json` (name, every_minutes, base64 script) | owner / agents | `scripts/due.py` |
| Results | `results/<name>.txt` | `scripts/due.py` | owner |
| Tools | `drive/JARVIS-Library/tools/*.json` | owner / agents | tool calls |

Scheduling: `.github/workflows/job.yml` hourly, `.github/workflows/learn.yml` daily. A Render
service (`jarvis-cloud-ce2b.onrender.com/health`) is pinged to stay awake.

## Page

Dependency-free HTML/CSS/JS at the site root; no build step. The core JARVIS app is the only
page: holographic core, real-time voice, face ID, vision, hand control, tool belt, self-learning
and HUD. The former hub is folded in as the **Mind** panel (`app/mind.js`):

- recall and links are local-first (`localStorage`, keys `jarvis.notes.v1` / `jarvis.links.v1`);
- create composes a studio brief client-side from a chosen photo;
- the chat is the console — commands and tools route through the same page.

Large libraries (face model, hand tracking, fonts) load from CDNs and are cached by `sw.js`.

## Shells

- `shells/desktop` — Electron wrapper with a local bridge.
- `shells/android` — Capacitor wrapper.
- `shells/face-vault` — face-vault cloud backend used by optional sync.

## Deployment map

| Surface | Target | Status |
|---------|--------|--------|
| JARVIS page | Pages `jarviscloud.pages.dev` + Surge alias `jarvis-cloud.surge.sh` ← this public repo (`app/` → `dist/`) ← `deploy-site.yml` | live |
| Engine | GitHub Actions + Render health | live |

## Rules

- Free only: free/keyless sources, free tiers.
- No secrets in `knowledge/`, the page or the repo.
- Destructive actions always ask first.
- Knowledge files are append-only by date; `latest.json` is a snapshot.
