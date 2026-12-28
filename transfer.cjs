const assert = require("node:assert/strict"),
  fs = require("fs"),
  vm = require("vm"),
  { JSDOM } = require("jsdom");
const base = process.argv[2];
if (!base) throw new Error("Provide the extracted Opera build directory.");
const read = (dir, f) => fs.readFileSync(dir + "/" + f, "utf8");
const fixture = read(".", "examples.json");
function launch(dir, api) {
  const m = JSON.parse(read(dir, "manifest.json"));
  assert.equal(m.manifest_version, 3);
  for (const key of [
    "permissions",
    "host_permissions",
    "content_scripts",
    "externally_connectable",
  ])
    assert(!(key in m));
  for (const name of Object.values(m.icons))
    assert(fs.existsSync(dir + "/" + name));
  let callback, destination;
  const mock = {
    runtime: { getURL: (name) => "test://" + name },
    tabs: {
      create: (o) => {
        destination = o.url;
      },
    },
    action: {
      onClicked: {
        addListener: (fn) => {
          callback = fn;
        },
      },
    },
  };
  vm.runInNewContext(read(dir, "open.js"), { [api]: mock });
  callback();
  assert.equal(destination, "test://shelf.html");
  const w = new JSDOM(read(dir, "shelf.html"), {
    url: "https://test.local/",
    runScripts: "outside-only",
  }).window;
  for (const e of w.document.querySelectorAll("[src],[href]")) {
    const name = e.getAttribute("src") || e.getAttribute("href");
    assert(fs.existsSync(dir + "/" + name), name + " missing from " + dir);
  }
  let blob,
    printed = 0;
  w.Blob = Blob;
  w.URL.createObjectURL = (x) => {
    blob = x;
    return "blob:test";
  };
  w.URL.revokeObjectURL = () => {};
  w.HTMLAnchorElement.prototype.click = function () {
    assert.equal(this.download, "position-shelf.json");
  };
  w.print = () => printed++;
  w.confirm = () => true;
  w.eval(read(dir, "format.js") + "\n" + read(dir, "shelf.js"));
  const get = (id) => w.document.getElementById(id);
  async function restore(s) {
    await get("restore").onchange({
      target: {
        files: [{ size: s.length, text: async () => s }],
        value: "backup.json",
      },
    });
  }
  return {
    w,
    get,
    restore,
    backup() {
      get("backup").click();
      return blob.text();
    },
    printed: () => printed,
  };
}
(async () => {
  for (const [a, b] of [
    [
      ["extension", "browser"],
      [base, "chrome"],
    ],
    [
      [base, "chrome"],
      ["extension", "browser"],
    ],
  ]) {
    const first = launch(...a),
      second = launch(...b);
    try {
      await first.restore(fixture);
      const data = await first.backup();
      assert.equal(JSON.parse(data).records.length, 2);
      await second.restore(data);
      await second.restore(data);
      assert.deepEqual(JSON.parse(await second.backup()), JSON.parse(data));
      second.get("shelf").querySelector("button").click();
      assert.equal(second.get("board").children.length, 64);
      second.get("print").click();
      assert.equal(second.printed(), 1);
      second.get("flip").click();
      assert.match(
        second.get("board").firstChild.getAttribute("aria-label"),
        /^h1/,
      );
      await second.restore("{bad data}");
      assert.deepEqual(JSON.parse(await second.backup()), JSON.parse(data));
    } finally {
      first.w.close();
      second.w.close();
    }
  }
  console.log(
    "Both manifest adapters, JSON transfers, duplicate imports, rotate and print dispatch passed.",
  );
})();
