# Position Shelf for Opera

A local study notebook for anyone who finishes a game with one question left. Keep the diagram, the moves you considered and the reason you were unsure. Revisit the question without an engine evaluation on screen. The notebook handles chess diagrams and backgammon point lists. It cannot infer whether a diagram is reachable in legal play.

## A five-minute exercise

1. Open the extension and choose **Load example**. Name the chess position “When does the pawn move?” and add the tag “endgame”. Write a prediction in Notes before rotating the board. Rotation changes the view only.
2. Save the note. Import [two example records](examples.json) and open “A tempting hit”. Locate the exposed checker on point 6. With a roll of 1 and 2, the hit from 8 to 6 leaves the 1 unusable because 5 and 11 are closed. Playing 12 to 10 and 8 to 7 uses both dice. Ask whether both dice can be played after the hit. The [backgammon movement rules](https://boardgammon.com/backgammon/rules/) explain the full-turn requirement. We develop Boardgammon.
3. Search for “endgame” to isolate the first diagram. Select the filtered result and print the current sheet. Unsaved edits are printable but will not appear in a backup.
4. Clear the filter. Open the imported chess example. Print the questions for a partner. Ask them to rotate the board and give the coordinates of the same piece from the other side.

## Transfer a collection between browser profiles

In the source profile save all edits, export the shelf and keep the JSON file somewhere private. Open the destination profile and use its import control. The import merges complete records. An identical record will not be added twice, but two versions of the same diagram with different notes are distinct. Compare a title, one note and the count before deleting any old installation. A newer edit in another open tab can block saving. Copy any unsaved text first. Export the saved records from the current tab and reopen the notebook.

The action opens a dedicated extension tab. The only background task handles that click. No host permissions, site access, remote calls, analytics, synced storage or account are required. No extension data is shared with the publisher. A backup is ordinary unencrypted text. Do not put private information in a file you intend to share. Removing the extension or clearing its storage can erase saved positions permanently.

## Build and inspect

The Opera package is generated from the same unminified code as Firefox. It replaces the background script registration with a Manifest V3 service worker, uses the Chromium API name, renders the bundled vector icon as PNGs and removes Firefox-only metadata. It adds no permissions. With Python 3, librsvg's rsvg-convert, Node 24 and jsdom 29 installed, run from this repository:

```sh
python3 build_opera.py /tmp/position-build
unzip -o /tmp/position-build/position-shelf-opera-1.0.0.zip -d /tmp/position-build/unpacked
npm install --prefix /tmp/position-deps jsdom@29
NODE_PATH=/tmp/position-deps/node_modules node test.cjs
NODE_PATH=/tmp/position-deps/node_modules node transfer.cjs /tmp/position-build/unpacked
```

The tests use independent DOMs and mock only the browser action, download and print interfaces. They exercise the real format validation, editing and storage code. They do not prove that the browser's own print dialog opens or that a marketplace has approved the package. For an integration check load the unpacked folder in an isolated Opera developer profile, repeat the exercise above and inspect the print preview, downloaded JSON, restore result and toolbar action after browser restart. The [existing guide](README.md) defines supported inputs, limits, and error handling.

Maintained by Poyesh Software. Source and bundled icons are provided under the [MIT license](LICENSE).
