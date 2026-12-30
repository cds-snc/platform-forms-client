# GC Accessibility Guidance for AI

Give your AI agent a starting point for accessibility work on a Government of Canada web project. The GC Forms team maintains this guidance. Your team confirms which requirements apply and can choose to set higher accessibility targets.

## 1. Get the guidance into your project

- **Copy it (available now):** Copy [accessibility-guidance.md](./accessibility-guidance.md) into your repo, for example at `docs/accessibility-guidance.md`. No npm setup needed.
- **Install it from npm (once published):** Add `@gcforms/accessibility-guidance-for-ai` as a dev dependency and point your agent at `node_modules/@gcforms/accessibility-guidance-for-ai/accessibility-guidance.md`. If your agent can't read installed dependencies, use the copy option.

## 2. Tell your agent when to read it

Create a short project accessibility profile (for example, `docs/accessibility-profile.md`). Record the applicable policy or regulation, the standard and edition it references, which parts of the service it covers, and any relevant dates. List project targets separately and link to your team's testing procedures.

Copying or installing the file isn't enough on its own. Add a note like this to the instructions your agent already reads (for example, `AGENTS.md`), and adjust the paths to match your repo:

> Before planning, making, or reviewing a change that affects how people complete a task or access its output, read `docs/accessibility-guidance.md` and `docs/accessibility-profile.md`. If either file is missing or unclear, flag what's missing rather than guessing which requirements apply.

For example, GC Forms keeps the shared guidance in this workspace and its draft profile in `documentation/`. An instruction in the GC Forms repo could say:

> Before planning, making, or reviewing a change that affects how people build or complete a form or access its output, read `packages/accessibility-guidance-for-ai/accessibility-guidance.md` and `documentation/accessibility-profile.md`. Flag anything the profile hasn't confirmed rather than assuming it applies.

## 3. Try it once

Give your agent a normal UI task without attaching the files. Check that it reads both and uses your project profile to explain what applies. If it doesn't, check the paths and whether the agent loads your project's instructions.
