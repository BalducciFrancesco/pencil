<p align="center"><img src="docs/icon.svg" width="120" alt="A pencil with sparkles"></p>
<h1 align="center">Pencil</h1>
<p align="center"><em>Architects still use a pencil to think.</em></p>

<p align="center"><img src="docs/demo.gif" width="800" alt="Two comments on a todo page, then /pencil:do adds tabs and a progress bar"></p>

**Vibe-coded websites all look the same** because we expect the bot to infer the style we want via mind-reading. It's not our fault, we first need to see it.

For us humans it's easier **to point at** what we want to change, stack it in a **list** we can read, and **ask the bot** to go through it in one step.

This came from a need of mine. It’s the same process as designing a website for someone else: you show it, they tell you what to change, and after (many) rounds it's done. The difference is that now it's between _you and yourself_, with the things you can't put into words until you see them.

## Install

In Claude Code, with Node.js 18 or later:

```
/plugin marketplace add BalducciFrancesco/pencil
/plugin install pencil@pencil
```

## Usage

Everything lives in the `.pencil/` folder, including the `todo.md`. Your codebase will never mention the pencil, so it can't end up in the published site. 

- `/pencil:install` opens your local site with the pencil in the bottom right corner.
- `/pencil:todo` adds a comment from the chat.
- `/pencil:do` applies the comments, the most important first, and asks you about the unclear ones.

## Uninstall

Just delete the `.pencil/` folder. That’s it.
