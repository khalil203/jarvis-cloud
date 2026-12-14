# JARVIS — one cloud mind

One repository, one page, one intelligence. JARVIS talks, sees, acts, remembers, learns every
day, keeps notes and links, and drafts studio briefs — without splitting into separate products.

**Live:** https://jarviscloud.pages.dev (alias https://jarvis-cloud.surge.sh)

## What is inside

| Part | Where | What it does |
|------|-------|--------------|
| Page | `app/` | The only page: core JARVIS (voice, vision, hands, memory, tools, learning) with the Mind panel (notes, links, briefs) folded in |
| Engine | `scripts/`, `knowledge/`, `drive/`, `results/`, `jobs.json`, `learn.json` | Daily learning, hourly jobs, tool library, results |
| Shells | `shells/desktop`, `shells/android`, `shells/face-vault` | Desktop and Android wrappers, face-vault cloud backend |
| Docs | `CONCEPT.md`, `docs/` | Product story, architecture, functions |

There are no separate module sites, brands or pages. The former hub page was folded into the
core: its notes, links and brief tools now live in the page's **Mind** panel.

## The page

- **Mind** — Recall (notes with search), Links (one list), Create (product photo → brief, copy).
- **Voice and brain** — real-time speech, streaming answers, several free AI providers, built-in model.
- **Eyes and hands** — face ID, emotion, camera look, hand control over the whole phone.
- **Memory, tools, learning** — committed tool calls, self-learning briefings, task HUD.
- **Console** — the chat itself runs every function; nothing is a separate app.

## Quickstart

```bash
python3 scripts/due.py        # run due jobs and health pings
python3 scripts/learn.py      # daily learning → knowledge/
npx serve app                 # preview the page locally
```

Deploy: just push. When `app/` changes, `deploy-site.yml` publishes `app/` to Surge and the page
updates https://jarviscloud.pages.dev (and the Surge alias). No manual step, one repo, one page.

Manual fallback (from the repo root):

```bash
rm -rf /tmp/jarvis-site && mkdir -p /tmp/jarvis-site
cp app/*.html app/*.css app/*.js app/*.json app/*.png app/*.svg app/*.webmanifest /tmp/jarvis-site/
npx -y surge /tmp/jarvis-site jarvis-cloud.surge.sh
```
