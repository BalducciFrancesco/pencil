---
name: open
description: Opens the pencil on a local website, a button in the bottom right corner to click any element and leave a comment as a todo. Installs it first if needed. Use when the user asks to open, run, start, install, add or update the pencil.
---

# Open the pencil

Everything lives in `.pencil/`, in the project root. **Never edit any other file of the project**. The pencil shows the site through a second local address and adds the button only there, so it can't end up in the published site.

If `.pencil/proxy.mjs` doesn't exist, or the user asked to update the pencil, start from **Install**. Otherwise go straight to **Run**.

## Install

1. Check that Node.js 18 or later is available (`node --version`). If not, tell the user and stop.
2. Create the folder, or update its code if it exists. Never overwrite `todo.md`:
   ```bash
   mkdir -p .pencil && rm -f .pencil/pencil.mjs .pencil/pencil.js && cp "${CLAUDE_SKILL_DIR}/files/"* .pencil/ && echo '*' > .pencil/.gitignore
   ```
   Copy the files as they are, with their icon and position. The two removed files are the old names of the code. The `.gitignore` inside keeps the whole folder out of git.

## Run

1. Make sure that the site’s development web server is running, and find its port. For plain HTML files, use `python3 -m http.server 8000 --bind 127.0.0.1`.
2. If there is a backend, make sure that it’s running too. If that one can't start, just serve the pages, which is enough to comment on the design.
3. Start the pencil server in the background: `node .pencil/proxy.mjs <site port> [pencil port]`. By default the pencil uses 4400: if that is taken, try another port at the end.
4. Tell the user, in a few lines:
   - to open the pencil's address instead of the usual one
   - to click the pencil, click an element, write the comment and save
   - that `/pencil:do` makes Claude work on all the comments
   - what doesn't work, if only the pages are served, and what is missing to start the rest
   - the commands from steps 1-3, to start everything next time
