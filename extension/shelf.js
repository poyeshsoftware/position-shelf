"use strict";
const $ = (id) => document.getElementById(id);
const fields = ["type", "title", "position", "notes", "tags"];
let records = [],
  selected = -1,
  rotated = false,
  unsaved = false,
  undoItem = null,
  base = null;
const storageKey = "position-shelf-v1";
const say = (t) => ($("status").textContent = t);
const value = () => Object.fromEntries(fields.map((k) => [k, $(k).value]));
const allow = () =>
  !unsaved || confirm("Discard the unsaved changes in this editor?");
function redraw() {
  const race = $("type").value === "race";
  const b = $("board");
  b.replaceChildren();
  b.className = race ? "race" : "";
  $("spec").textContent = race
    ? "White stacks / Black stacks"
    : "Chess position (FEN)";
  $("printTitle").textContent = $("title").value || "Study sheet";
  $("printData").textContent = [
    $("position").value,
    $("notes").value,
    $("tags").value,
  ]
    .filter(Boolean)
    .join("\n\n");
  $("print").disabled = true;
  if (!$("position").value.trim()) {
    $("caption").textContent =
      "Paste a position or load the example for this board.";
    return;
  }
  try {
    const { cells, caption } = Format[$("type").value]($("position").value);
    const names = {
      k: "king",
      q: "queen",
      b: "bishop",
      r: "rook",
      p: "pawn",
      n: "knight",
    };
    (rotated ? cells.reverse() : cells).forEach(
      ({ name, mark, value: p }, i) => {
        const cell = document.createElement("span");
        cell.className = race
          ? "point"
          : "square" + ((i + Math.floor(i / 8)) % 2 ? " dark" : "");
        cell.setAttribute("role", "img");
        const human = race
          ? mark === "–"
            ? "empty"
            : (mark[0] === "W" ? "White " : "Black ") + mark.slice(1)
          : p === "."
            ? "empty"
            : (p === p.toUpperCase() ? "White " : "Black ") +
              names[p.toLowerCase()];
        cell.setAttribute("aria-label", name + ", " + human);
        const label = document.createElement("small");
        label.textContent = name;
        const piece = document.createElement(race ? "b" : "span");
        piece.textContent = mark;
        cell.append(label, piece);
        b.append(cell);
      },
    );
    $("caption").textContent =
      caption + " " + (rotated ? "Rotated view." : "Standard view.");
    $("print").disabled = false;
  } catch (e) {
    $("caption").textContent = e.message;
  }
}
function list() {
  const q = $("search").value.toLowerCase().trim();
  $("shelf").replaceChildren();
  $("size").textContent = records.length;
  records.forEach((v, i) => {
    if (!Object.values(v).some((s) => s.toLowerCase().includes(q))) return;
    const li = document.createElement("li"),
      btn = document.createElement("button");
    btn.setAttribute("aria-current", String(i === selected));
    btn.textContent = (v.type === "chess" ? "Chess · " : "Race · ") + v.title;
    btn.onclick = () => {
      if (allow()) edit(i);
    };
    li.append(btn);
    $("shelf").append(li);
  });
  if (!$("shelf").children.length)
    $("shelf").textContent = records.length
      ? "No matches."
      : "Your saved positions will appear here.";
}
function edit(i) {
  selected = i;
  const v = records[i] || { type: "chess" };
  fields.forEach((k) => ($(k).value = v[k] || ""));
  rotated = unsaved = false;
  $("remove").hidden = i < 0;
  $("save").textContent = i < 0 ? "Save position" : "Update position";
  say("");
  list();
  redraw();
}
function persist(next) {
  const data = JSON.stringify({ version: 1, records: next });
  if (next.length > 500 || data.length > 950000)
    throw Error("Shelf limit reached. Export a backup and clear space first.");
  if (localStorage.getItem(storageKey) !== base)
    throw Error(
      "Another tab changed the shelf. Copy your unsaved text, then reload this tab before saving.",
    );
  localStorage.setItem(storageKey, data);
  base = data;
  records = next;
  list();
}
function attempt(fn) {
  try {
    fn();
  } catch (e) {
    say(e.message || "Storage unavailable. Copy your notes before leaving.");
  }
}
$("edit").oninput = () => {
  unsaved = true;
  redraw();
};
$("edit").onsubmit = (e) => {
  e.preventDefault();
  attempt(() => {
    const r = Format.record(value()),
      next = records.slice(),
      i = selected < 0 ? next.length : selected;
    next[i] = r;
    persist(next);
    edit(i);
    say("Saved on this device.");
  });
};
$("new").onclick = () => {
  if (allow()) {
    edit(-1);
    $("title").focus();
  }
};
$("sample").onclick = () => {
  if (
    $("position").value &&
    !confirm("Replace the current position with an example?")
  )
    return;
  $("position").value =
    $("type").value === "chess"
      ? "8/4k3/8/3K4/4P3/8/8/8 w - - 0 1"
      : "24:2 13:5 8:3 6:5 / 1:2 12:5 17:3 19:5";
  unsaved = true;
  redraw();
};
$("search").oninput = list;
$("flip").onclick = () => {
  rotated = !rotated;
  redraw();
};
$("print").onclick = () => window.print();
$("remove").onclick = () =>
  attempt(() => {
    if (
      selected < 0 ||
      !confirm("Remove this saved position and discard unsaved changes?")
    )
      return;
    const last = records[selected];
    persist(records.filter((_, i) => i !== selected));
    undoItem = last;
    edit(-1);
    $("undo").hidden = false;
    say("Removed. Undo is available until the next removal or reload.");
  });
$("undo").onclick = () =>
  attempt(() => {
    if (!undoItem) return;
    persist(records.concat(undoItem));
    undoItem = null;
    $("undo").hidden = true;
    say("Restored to the end of the shelf.");
  });
$("backup").onclick = () =>
  attempt(() => {
    const data = JSON.stringify({ version: 1, records }, null, 2);
    const a = document.createElement("a");
    a.download = "position-shelf.json";
    a.href = URL.createObjectURL(
      new Blob([data], { type: "application/json" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    say(
      "Export requested for saved records. This unencrypted file includes notes and tags.",
    );
  });
$("restore").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  if (file.size > 5000000) {
    say("Select a JSON file smaller than 5 MB.");
    return;
  }
  try {
    const incoming = Format.decode(await file.text());
    const next = records.slice(),
      seen = new Set(next.map((v) => JSON.stringify(v)));
    for (const v of incoming) {
      const k = JSON.stringify(v);
      if (!seen.has(k)) {
        next.push(v);
        seen.add(k);
      }
    }
    const delta = next.length - records.length;
    if (!delta) {
      say("No new records in this backup.");
      return;
    }
    if (confirm("Merge " + delta + " new records into this shelf?")) {
      persist(next);
      say("Imported " + delta + " new records.");
    }
  } catch (e) {
    say("Import stopped. " + e.message);
  }
};
edit(-1);
attempt(() => {
  const stored = localStorage.getItem(storageKey);
  if (stored !== null) records = Format.decode(stored);
  base = stored;
  list();
});
