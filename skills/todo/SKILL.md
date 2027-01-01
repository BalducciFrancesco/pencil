---
name: todo
description: Adds a todo to the pencil's list (.pencil/todo.md) with status TODO and a priority, the same as a comment left with the pencil on the website. Use when the user wants to note a change for later instead of making it now.
argument-hint: "[high|medium|low] what should change"
---

# Add a todo

Add this to the list, without making the change: $ARGUMENTS

1. If `.pencil/todo.mjs` doesn't exist, follow only the **Install** section of the `open` skill of this plugin.
2. Take the priority from the user's words. If they give none, choose it: `high` if something is broken or blocks a visitor, `low` if it is a detail, `medium` otherwise.
3. Add one todo for each separate change, using the user's own words. For example:
   ```bash
   node .pencil/todo.mjs add medium 'Page: /pricing' <<'EOF'
   center the plan names
   EOF
   ```
   The second argument specifies where, assuming they mentioned it.
4. Answer with one line per todo, for example: `Added TODO #3 "center the plan names" (medium priority)`.
