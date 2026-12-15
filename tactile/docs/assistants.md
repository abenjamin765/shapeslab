---
summary: Give your AI coding assistant the docs and the rules, and it will use Tactile the way it was designed.
---

# Assistants

Tactile is written to be used by an AI coding assistant as well as by a person. Every component's documentation is a Markdown file next to its code. The site also publishes an `llms.txt` index and a skill for coding assistants that holds its rules.

## The skill

The Tactile skill (`.agents/skills/tactile/SKILL.md` once installed) is a skill in the open format that Claude Code and other assistants load. It tells the assistant:

- to start every new page from the page layer, so it has the language's ground, type and tiles;
- when to reach for which component;
- the markup and API conventions;
- the rules an assistant is most likely to break: thick glass under text, never hard-coding timings, and keeping reduced motion intact.

`npx shapeslab tactile` installs it in `.agents/skills/tactile/` (Cursor, Codex and others) and in `.claude/skills/tactile/` (Claude Code). Its pointers (`components/…/README.md`, `docs/…`, `llms-full.txt`) are paths inside the installed `shapes/` folder.

Other assistants that read `AGENTS.md` can be pointed at the file instead:

```md
When building UI, follow .agents/skills/tactile/SKILL.md, start new pages from shapes/components/page/README.md, and read each component's README before using it.
```

## llms.txt

On the site, `shapeslab.dev/tactile/llms.txt` lists every guide and component README with a one-line summary. `llms-full.txt`, on the site and in the installed `shapes/` folder, holds all of the language's documentation in one file, which is useful when you paste context into a chat.

## What to ask for

Name the intent and the component, and let the docs do the rest:

- "Build a portfolio page with Tactile: a hero, six projects in a grid, and a FAQ."
- "Add a Tactile menu to each project card with Open, Copy link and Remove."
- "Make the site's navigation a Tactile island that opens into a contact card."
- "Use the Tactile filter to switch the grid between Product and Research."

Ask the assistant to check its work the way we check ours: keyboard first, then with reduced motion on, then at a 375 px width.
