"use strict";
const Format = (() => {
  const figures = {
    K: "♔",
    Q: "♕",
    R: "♖",
    B: "♗",
    N: "♘",
    P: "♙",
    k: "♚",
    q: "♛",
    r: "♜",
    b: "♝",
    n: "♞",
    p: "♟",
  };
  function must(ok, msg) {
    if (!ok) throw new Error(msg);
  }
  function chess(s) {
    const [placement, ...tail] = s.trim().split(/\s+/);
    must(
      !tail.length ||
        (tail.length === 5 &&
          /^[wb]$/.test(tail[0]) &&
          /^(?:-|(?=[KQkq])K?Q?k?q?)$/.test(tail[1]) &&
          /^(?:-|[a-h][36])$/.test(tail[2]) &&
          /^\d+$/.test(tail[3]) &&
          /^[1-9]\d*$/.test(tail[4])),
      "Use only piece placement or all six standard FEN fields.",
    );
    const rows = placement.split("/");
    must(rows.length === 8, "Supply eight ranks separated by slashes.");
    const cells = [];
    for (const [i, r] of rows.entries()) {
      must(
        /^[prnbqkPRNBQK1-8]+$/.test(r) && !/[1-8]{2}/.test(r),
        "Invalid FEN symbols or consecutive digits.",
      );
      const expanded = r.replace(/[1-8]/g, (x) => ".".repeat(+x));
      must(
        expanded.length === 8,
        "Rank " + (8 - i) + " must span eight files.",
      );
      must(
        (i !== 0 && i !== 7) || !/[Pp]/.test(r),
        "A pawn cannot stay on the promotion rank.",
      );
      [...expanded].forEach((p, f) =>
        cells.push({
          name: "abcdefgh"[f] + (8 - i),
          mark: figures[p] || "",
          value: p,
        }),
      );
    }
    for (const side of ["K", "k"]) {
      const sidePieces = cells.filter(
        (c) =>
          c.value !== "." && (side === "K" ? /[A-Z]/ : /[a-z]/).test(c.value),
      );
      must(
        sidePieces.filter((c) => c.value === side).length === 1,
        "Include one king of each color.",
      );
      must(
        sidePieces.length <= 16 &&
          sidePieces.filter((c) => c.value.toLowerCase() === "p").length <= 8,
        "Too many pieces or pawns on one side.",
      );
    }
    return {
      cells,
      caption: tail.length
        ? (tail[0] === "w" ? "White" : "Black") + " to move."
        : "Piece placement only. Side to move unspecified.",
    };
  }
  function race(s) {
    const parts = s.trim().split("/");
    must(parts.length === 2, "Use White / Black with common point numbers.");
    const filled = new Map(),
      notes = [];
    for (const [i, text] of parts.entries()) {
      let bar = 0,
        total = 0;
      const side = i === 0 ? "W" : "B";
      if (text.trim() !== "-")
        for (const entry of text.trim().split(/\s+/)) {
          must(
            /^(?:[1-9]|1\d|2[0-4]|bar):(?:[1-9]|1[0-5])$/.test(entry),
            "Use point:count, bar:count or a dash.",
          );
          const [at, n] = entry.split(":");
          total += Number(n);
          if (at === "bar") {
            must(!bar, "Repeated bar.");
            bar = +n;
          } else {
            must(!filled.has(+at), "Repeated point " + at + ".");
            filled.set(+at, side + n);
          }
        }
      must(total <= 15, "Each side has at most 15 checkers.");
      notes.push(
        (i ? "Black" : "White") + " · bar " + bar + ", off " + (15 - total),
      );
    }
    const cells = Array.from({ length: 24 }, (_, j) =>
      j < 12 ? 13 + j : 24 - j,
    ).map((n) => ({ name: n, mark: filled.get(n) || "–" }));
    return {
      cells,
      caption: notes.join(" / ") + ". White moves toward point 1.",
    };
  }
  function record(v) {
    must(v && ["chess", "race"].includes(v.type), "Unknown board.");
    const obj = { type: v.type };
    for (const [k, max] of Object.entries({
      title: 100,
      position: 220,
      tags: 200,
      notes: 4000,
    })) {
      must(
        typeof v[k] === "string" && v[k].length <= max,
        "Invalid " + k + ".",
      );
      obj[k] = v[k].trim();
    }
    must(obj.title.length > 0, "Add a title.");
    (v.type === "chess" ? chess : race)(obj.position);
    return obj;
  }
  function decode(s) {
    const obj = JSON.parse(s);
    must(
      obj &&
        obj.version === 1 &&
        Array.isArray(obj.records) &&
        obj.records.length <= 500,
      "Expected a Position Shelf v1 file with up to 500 records.",
    );
    return obj.records.map(record);
  }
  return { chess, race, record, decode };
})();
