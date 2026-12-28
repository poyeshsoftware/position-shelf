# Position Shelf

Save the **position and the question** you want to revisit. This is a local study notebook for Firefox. Paste a chess position or a list of backgammon stacks, write down the reply you missed and tag it. You can reopen a diagram, look at the other side, print it or export the whole notebook.

There is no analysis engine, account, page reader or live connection to a game. The toolbar button opens a separate extension page without searching existing tabs. The extension requests no host access or special permissions. No browsing data is collected.

## Try it locally

1. Download the [source](https://github.com/poyeshsoftware/position-shelf/archive/refs/heads/main.zip) and extract it. Use desktop Firefox 142 or newer.
2. Open `about:debugging#/runtime/this-firefox`. Choose **Load Temporary Add-on**, then select `extension/manifest.json`. Open Position Shelf from the extensions menu.
3. Choose **Load example**, add a title and select **Save position**. Rotate the diagram. Select **New position** and switch boards to see the second example.
4. Save a JSON backup before removing a temporary install or restarting. A temporary development installation can lose its storage on removal. This source release is unsigned. It does not change any browser security preferences or install an update service.

The supplied zip can also be inspected with `unzip -l`. It contains only the seven files in `extension/`. Development tests and example data stay outside the package.

## A king or a pawn?

Paste this six-field FEN.

```text
8/4k3/8/3K4/4P3/8/8/8 w - - 0 1
```

- **Title** · Who gets e5?
- **Note** · Compare Ke5 with e5. Which reply holds the draw after the pawn push?
- **Tags** · king and pawn, opposition

Rotate the view, print a sheet, then compare your conclusion to [the complete reply table](https://poyeshsoftware.github.io/board-study-lab/opposition/). For a separate exercise on why counting exits matters, see the [Chess Moment lesson on stalemate](https://boardgammon.com/chess/learn/check-mate-stalemate/).

You may also paste the first FEN field alone. Ranks go from eight down to one and uppercase letters are White. The parser checks eight ranks of eight squares, one king per side, basic piece limits, promotion ranks and the syntax of optional metadata. It does not replay a history, verify castling or en passant eligibility, check adjacent kings or determine the result. A successful diagram is not evidence that the game position was legal.

## A two-checker decision

```text
8:1 12:1 / 5:2 6:1 11:2 14:2 15:2 16:2 20:2 22:2
```

Use **Backgammon**. White moves toward 1 and has 13 off. Ask whether White can hit on 6 with a roll of 1 and 2. Try using the 1 after the hit. Then look for a play with both dice and compare with [Boardgammon’s turn rules](https://boardgammon.com/backgammon/rules/).

- Both sides use a single point numbering, even when rotated. The top row is 13 through 24 and the bottom runs 12 back to 1. Labels W3 and B3 mean stacks of three.
- Use `bar:1` for a checker on the bar. A dash means no active checkers for a side, as in `bar:1 4:3 / -`. Omitted checkers are off. Do not mix point numbers from two opponents' perspectives.
- Stacks may appear in any order. Values must be positive and sum to at most 15 per side. Point numbers run from 1 to 24 and a point cannot appear twice. Put roll values or cube information in the note.

## Backups and privacy

Open **Backup & restore** to download a UTF-8 JSON file. It includes all saved records, even when a filter is active. The notebook and export are plain text. Anyone who can access that browser profile or exported file may read the notes. Avoid names, account identifiers or material you cannot share. Use the notebook after play and respect the rules of the site where you are playing.

The file has an integer `version` and a `records` array. Each record requires a type, title, position, notes and tags. [Download two examples](examples.json). On import all rows are parsed before any save. Outer whitespace is trimmed. An identical record is skipped. A changed note is imported as another record, so merging cannot overwrite an existing note. Approve the new-record count only after checking the file. The backup has no scripts or executable fields. Imported text renders as text.

| Limit | Current behavior |
| --- | --- |
| 500 saved positions or 950,000 serialized JS string units | A larger write is rejected before replacing the old shelf |
| 100 title, 220 position, 4,000 note and 200 tag characters | Long records are rejected on import |
| Import over 5,000,000 bytes | Rejected before reading |
| Another tab has saved | A stale editor checks the stored string and refuses to replace it. Copy unsaved text, then reload. There is no multi-writer locking. |
| Remove a note | Undo restores the latest removed note until another removal or reload |

Printing uses the current diagram and text, even before saving. Saving stores the position rather than its rotation. Titles and notes remain searchable. The app uses localStorage scoped to the extension origin, so there is no cross-profile sync. Backup files and printouts are under your control. This code never contacts the linked resources in this guide.

## Reproduce the checks

Use Node 24 in a disposable checkout. Dependencies are test-only.

```sh
npm install --no-save --ignore-scripts jsdom@27.4.0 web-ext@9.4.0
node test.cjs
npx web-ext lint --source-dir extension
npx web-ext build --source-dir extension
```

The DOM test exercises notation errors, both diagram geometries, tag filtering, untrusted text, creating and updating the list, export-format decoding, removal, restoring a note and cross-tab change detection. It does not exercise native browser menus or the print dialog. For manual QA try a private session, a long note, high zoom and an export/import round trip after restarting.

MIT license. Original AI-assisted work maintained by Poyesh Software. No live match records, fonts or external artwork are bundled.
