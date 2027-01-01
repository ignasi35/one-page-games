# one-page-games

Open [`index.html`](./index.html) to browse the games. Each game is self-contained in its own folder and works offline.

The site defaults to Catalan. The language menu in the top-right corner switches between Catalan and English across the launcher and both games; the choice is stored locally.

Tile Transform has 200 fixed, deterministic levels covering shifts, mirrors, gravity, color changes, and combined transformations. The example and puzzle grids change size independently on every level.

Transformation combinations unlock after level 10 (up to two at once) and level 30 (up to three at once).

Starting at level 70, each colored tile can have its own transformation. These tiles do not overlap before level 90. From level 90, they may overlap and mix colors: red plus blue makes purple, blue plus yellow makes green, and red plus yellow makes orange. All mixed colors are available in the palette.

The game stores the last visited level and completed levels in local storage. The level chooser shows completed levels plus the next playable level.

Correct and incorrect answers use bold, color-coded feedback with an emoji in a compact bottom status badge. A correct answer advances after two seconds, or immediately when Next is clicked.

## Testing

Run the game tests with Node.js:

```sh
node --test games/tile-transform/game.test.cjs
node --test games/sudoku/game.test.cjs
```

Sudoku starts with a full-screen setup form for Traditional or Sudoku Fast and Easy, Medium, Hard, Harder, or HARDEST difficulty. Setup choices are remembered in local storage. Both styles generate unique puzzles offline. Traditional has no visual hints; Sudoku Fast highlights matching numbers, related cells, and conflicts in amber as you play. Incorrect entries are never shown in red, and neither style fills other squares automatically. Draft mode lets players toggle multiple small candidate numbers in a cell without entering a final answer.
