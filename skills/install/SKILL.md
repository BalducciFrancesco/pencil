---
name: install
description: Installs or starts the pencil on a local website, a button in the bottom right corner to click any element and leave a comment as a todo. Use when the user asks to install, add, start, update or remove the pencil.
---

# Install the pencil

Everything lives in `.pencil/`, in the project root. **Never edit any other file of the project**: no script tags, dependencies, config or `.gitignore`. The pencil shows the site through a second local address and adds the button only there, so it can't end up in the published site.

1. Check that Node.js 18 or later is available (`node --version`). If not, tell the user and stop.
2. Create the folder, or update its code if it exists. Never overwrite `todo.md`:
   ```bash
   mkdir -p .pencil && cp "${CLAUDE_SKILL_DIR}/files/pencil.mjs" "${CLAUDE_SKILL_DIR}/files/pencil.js" .pencil/ && echo '*' > .pencil/.gitignore
   ```
   Copy the files as they are, with their icon and position. The `.gitignore` inside keeps the whole folder out of git.
3. Find the port of the site's development server. If it isn't running, start it in the background with the project's own command. For plain HTML files, use `python3 -m http.server 8000 --bind 127.0.0.1`. If the site has a backend that can't start, don't try to repair the project: serve only its pages, which is enough to comment on the design.
4. Start the pencil in the background: `node .pencil/pencil.mjs serve <site port>`. It uses port 4400; if that is taken, add another port at the end.

   Claude Code's sandbox can block local ports (`EPERM`). If the sandbox is on, run the servers of steps 3 and 4 outside it from the start, with the usual permission request. Both must listen only on 127.0.0.1.
5. Check that the page has the pencil: `curl -s -H 'Sec-Fetch-Dest: document' http://localhost:4400/ | tail -c 60` ends with the `/__pencil/pencil.js` script.
6. Tell the user, in a few lines:
   - to open the pencil's address instead of the usual one
   - to click the pencil, click an element, write the comment, choose a priority and save
   - that `/pencil:do` applies the comments
   - what doesn't work, if only the pages are served, and what is missing to start the rest
   - the commands from steps 3 and 4, to start everything next time

## Remove it

Stop the `pencil.mjs` process and delete `.pencil/`. If `todo.md` still has rows that aren't `DONE`, say so before deleting.
