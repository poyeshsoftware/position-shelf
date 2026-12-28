const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { JSDOM } = require("jsdom");
const file = (x) => fs.readFileSync("extension/" + x, "utf8");
const w = new JSDOM(file("shelf.html"), {
  url: "https://example.test/",
  runScripts: "outside-only",
}).window;
w.confirm = () => true;
w.eval(file("format.js") + "\n" + file("shelf.js") + "\nwindow.api=Format;");
const get = (id) => w.document.getElementById(id);
const click = (id) => get(id).click();
const fill = (id, val) => {
  get(id).value = val;
  get(id).dispatchEvent(new w.Event("input", { bubbles: true }));
};
click("sample");
assert.equal(get("board").children.length, 64);
assert.match(get("board").firstChild.getAttribute("aria-label"), /^a8/);
click("flip");
assert.match(get("board").firstChild.getAttribute("aria-label"), /^h1/);
fill("title", "<em>Study</em>");
fill("notes", "Compare king moves");
click("save");
assert.equal(get("size").textContent, "1");
assert.equal(get("shelf").querySelectorAll("em").length, 0);
const first = w.localStorage.getItem("position-shelf-v1");
click("new");
fill("type", "race");
click("sample");
assert.equal(get("board").children.length, 24);
assert.match(get("caption").textContent, /off 0/);
fill("title", "Stack");
click("save");
assert.equal(get("size").textContent, "2");
fill("search", "king");
assert.equal(get("shelf").querySelectorAll("li").length, 1);
click("remove");
assert.equal(get("size").textContent, "1");
click("undo");
assert.equal(get("size").textContent, "2");
assert.equal(w.api.decode(first).length, 1);
for (const fen of [
  "8/8/8/8/8/8/8/8",
  "4k3/8/8/8/8/8/8/3K31",
  "4k3/8/8/8/8/8/8/3K4 z - - 0 1",
  "4k3/8/8/8/8/8/8/3K3P",
])
  assert.throws(() => w.api.chess(fen));
for (const board of ["1:2 / 1:4", "2:11 3:6 / -", "- / 0:2", "- / bar:2 bar:1"])
  assert.throws(() => w.api.race(board));
assert.match(w.api.race("bar:1 4:3 / -").caption, /bar 1, off 11/);
assert.throws(() => w.api.decode('{"version":2,"records":[]}'));
assert.throws(() => w.api.decode('{"version":1,"records":[{}]}'));
w.localStorage.setItem("position-shelf-v1", first);
fill("title", "Race");
fill("type", "race");
click("sample");
click("save");
assert.match(get("status").textContent, /Another tab/);
assert.equal(w.localStorage.getItem("position-shelf-v1"), first);
console.log(
  "Passed geometry, parsing, CRUD, search, backup, undo, text safety and concurrent edit tests.",
);
w.close();
