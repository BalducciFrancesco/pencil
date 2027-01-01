// The todo list: reads and writes todo.md, in this same folder.
//   node .pencil/todo.mjs add <high|medium|low> [where]                      (the comment comes from stdin)
//   node .pencil/todo.mjs set <id> <TODO|UNSURE|DONE> [high|medium|low]      (the note comes from stdin)
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const TODO_FILE = fileURLToPath(new URL("todo.md", import.meta.url));
const PRIORITIES = ["high", "medium", "low"];
const STATUSES = ["TODO", "UNSURE", "DONE"];
const EMPTY_LIST = `# Todo

| ID | Status | Priority | Todo | Where | Note |
|---|---|---|---|---|---|
`;

export function addTodo(text, priority = "medium", where = "") {
  if (!text?.trim()) throw new Error("the comment is empty");
  checkIsOneOf(PRIORITIES, priority);

  const list = readList();
  const id = highestId(list) + 1;
  const row = formatRow([id, "TODO", priority, toCell(text, 2000), toCell(where, 300), ""]);
  fs.writeFileSync(TODO_FILE, `${list.trimEnd()}\n${row}\n`);
  return id;
}

function updateTodo(id, status, newPriority, newNote) {
  checkIsOneOf(STATUSES, status);
  if (newPriority) checkIsOneOf(PRIORITIES, newPriority);

  let found = false;
  const lines = readList().split("\n").map((line) => {
    const cells = splitRow(line);
    if (cells.length !== 6 || cells[0] !== String(id)) return line;

    found = true;
    const [, , priority, text, where, note] = cells;
    return formatRow([id, status, newPriority || priority, text, where, toCell(newNote, 500) || note]);
  });

  if (!found) throw new Error(`there is no todo ${id}`);
  fs.writeFileSync(TODO_FILE, lines.join("\n"));
}

function readList() {
  return fs.existsSync(TODO_FILE) ? fs.readFileSync(TODO_FILE, "utf8") : EMPTY_LIST;
}

function highestId(list) {
  const ids = [...list.matchAll(/^\| *(\d+) *\|/gm)].map((match) => Number(match[1]));
  return Math.max(0, ...ids);
}

function formatRow(cells) {
  return `| ${cells.join(" | ")} |`;
}

function splitRow(line) {
  const unescapedPipe = /(?<!\\)\|/;
  // The row starts and ends with a pipe, so the first and last parts are empty.
  return line.split(unescapedPipe).slice(1, -1).map((cell) => cell.trim());
}

// Makes any text safe to put in a table cell: one line, limited length, pipes escaped.
function toCell(text, maxLength) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|");
}

function checkIsOneOf(allowed, value) {
  if (!allowed.includes(value)) throw new Error(`"${value}" is not one of: ${allowed.join(", ")}`);
}

function readStdin() {
  return process.stdin.isTTY ? "" : fs.readFileSync(0, "utf8");
}

function runCommand([command, ...args]) {
  if (command === "add") {
    const [priority, where] = args;
    const id = addTodo(readStdin(), priority, where);
    console.log(`Added TODO #${id}`);
  } else if (command === "set") {
    const [id, status, priority] = args;
    updateTodo(id, status, priority, readStdin());
    console.log(`TODO #${id}: ${status}`);
  } else {
    throw new Error("usage: todo.mjs add <priority> [where] | set <id> <status> [priority]");
  }
}

// Only when run from the command line, not when proxy.mjs imports this file.
const isMainFile = fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMainFile) {
  try {
    runCommand(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
