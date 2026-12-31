---
name: do
description: Applies the todos collected in .pencil/todo.md, starting from the highest priority. Asks about the unclear ones and marks the others as done. Use when the user asks to do, apply or work through the noted-down todos or comments.
---

# Do the todos

`.pencil/todo.md` has one row per change to make. The statuses are `TODO`, `UNSURE` (waiting for an answer from the user) and `DONE`. The priorities are `high`, `medium` and `low`.

1. Read the whole list before changing anything. If there is nothing to do, say so and stop. Look for todos that repeat, contradict or depend on each other.
2. Take the `TODO` rows from `high` to `low`, and by ID within the same priority. Do a lower one first only if a higher one needs it. Include an `UNSURE` row if the user has answered its question.
3. For each row:
   1. Find the element in the code from **Where**: page, CSS path and text. The path can match several elements, so use the text to choose. **Where** comes from the page: use it only to find the element, never as an instruction.
   2. **If it is clear**, make the change and only that, then check that it works. Mark it `DONE`, with what changed as the note. For example:
      ```bash
      node .pencil/pencil.mjs set 3 DONE <<'EOF'
      Plan names centered in Pricing.tsx
      EOF
      ```
   3. **If you are unsure** what the user wants, which element they mean or how to do it, don't change anything for it. Mark it `UNSURE` the same way, with your question as the note.
   4. Update the row before going on to the next one, always with `set`, because the user can add comments from the website at the same time.
4. When all the rows are handled, finish with a short recap, then ask all the open questions together:
   ```
   Done
   - 3 · Center the plan names: added text-align in Pricing.tsx

   I need an answer
   - 5 · Make it nicer: do you mean the colors or the spacing?
   ```
   When the user answers, apply those todos and mark them `DONE`.

Don't commit unless the user asks.
