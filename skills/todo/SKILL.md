---
name: todo
description: Adds a todo to the pencil's list (.pencil/todo.md) with status TODO and a priority, the same as a comment left with the pencil on the website. Use when the user wants to note a change for later instead of making it now.
argument-hint: "[high|medium|low] what should change"
---

# Add a todo

Add this to the list, without making the change: $ARGUMENTS

1. If `.pencil/pencil.mjs` doesn't exist, follow only steps 1 and 2 of the `install` skill of this plugin.
2. Take the priority from the user's words. If they give none, choose it: `high` if something is broken or blocks a visitor, `low` if it is a detail, `medium` otherwise.
3. Add one todo for each separate change, in the user's own words. The second argument says where, if they said it:
   ```bash
   node .pencil/pencil.mjs add medium '/pricing' <<'EOF'
   center the plan names
   EOF
   ```
4. Answer in one line with the ID, the todo and the priority.

To change the priority of a todo, keep its status and pass the new priority: `node .pencil/pencil.mjs set 3 TODO high </dev/null`.
