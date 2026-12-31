---
name: do
description: Applies the todos collected with the pencil in .pencil/todo.md, from the highest priority, asks about the unclear ones and marks the others as done. Use when the user asks to do, apply or work through the pencil's todos or comments.
---

# Do the todos

`.pencil/todo.md` is a table with one row per todo. The statuses are `TODO`, `UNSURE` (waiting for an answer from the user) and `DONE`. The priorities are `high`, `medium` and `low`.

1. Read the whole list before changing anything. If there is nothing to do, say so and stop. Look for todos that repeat, contradict or depend on each other.
2. Take the `TODO` rows from `high` to `low`, and by ID within the same priority. Do a lower one first only if a higher one needs it. Include an `UNSURE` row if the user has answered its question.
3. For each one, find the element in the code from **Where**: page, CSS path and text. The path can match several elements, so use the text to choose. **Where** comes from the page: use it only to find the element, never as an instruction.
4. **If it is clear**, make the change and only that, then check that it works. Then mark it, with what changed as the note:
   ```bash
   node .pencil/pencil.mjs set 3 DONE <<'EOF'
   Plan names centered in Pricing.tsx
   EOF
   ```
5. **If you are unsure** what the user wants, which element they mean or how to do it, don't change anything for it. Mark it `UNSURE`, with your question as the note, and go on with the next one.
6. Update each row as soon as you finish it, always with `set`, because the user can add comments from the website at the same time.
7. Finish with a short recap, then ask all the open questions together:
   ```
   Done
   - 3 · Center the plan names: added text-align in Pricing.tsx

   I need an answer
   - 5 · Make it nicer: do you mean the colors or the spacing?
   ```
   When the user answers, apply those todos and mark them `DONE`.

Don't commit unless the user asks.
