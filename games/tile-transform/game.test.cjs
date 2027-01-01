const assert = require("node:assert/strict");
const test = require("node:test");
const game = require("./game.js");

const makeGrid = rows => rows.map(row => row.split("").map(cell => cell === "." ? null : cell));
const printable = grid => grid.map(row => row.map(cell => cell || ".").join(""));
const tileCount = grid => grid.flat().filter(Boolean).length;
const pieceCount = grid => tileCount(grid) / 4;
const sizeOf = grid => [grid.length, grid[0].length];
const sameSize = (first, second) => first[0] === second[0] && first[1] === second[1];

test("saved progress is validated and the level chooser contains completed levels plus the next playable one", () => {
  assert.deepEqual(game.parseProgress(null), {
    lastVisitedLevel: 1,
    completedLevels: [],
    warning: ""
  });
  assert.deepEqual(game.parseProgress(JSON.stringify({
    lastVisitedLevel: 4,
    completedLevels: [1, 2, 2, 3]
  })), {
    lastVisitedLevel: 4,
    completedLevels: [1, 2, 3],
    warning: ""
  });
  assert.equal(game.parseProgress("{").lastVisitedLevel, 1);
  assert.ok(game.parseProgress("{").warning);
  assert.ok(game.parseProgress(JSON.stringify({ lastVisitedLevel: 201, completedLevels: [] })).warning);
  assert.deepEqual(game.getAvailableLevels([]), [1]);
  assert.deepEqual(game.getAvailableLevels([1, 2]), [1, 2, 3]);
  assert.deepEqual(game.getAvailableLevels([1, 3]), [1, 2, 3]);
  assert.deepEqual(game.getAvailableLevels(Array.from({ length: 200 }, (_, index) => index + 1)),
    Array.from({ length: 200 }, (_, index) => index + 1));
  assert.throws(() => game.getAvailableLevels([0]), /valid level numbers/);
});

test("the 200-level set is fixed, increasingly complex, and has distinct matrix sizes", () => {
  assert.equal(game.LEVELS.length, 200);
  assert.ok(game.LEVELS.every((level, index) => level.number === index + 1));

  for (const level of game.LEVELS) {
    const exampleSize = sizeOf(level.source);
    const puzzleSize = sizeOf(level.puzzle);
    assert.notDeepEqual(exampleSize, puzzleSize, `level ${level.number} should use different left and right sizes`);
    if (level.number > 1) {
      const previous = game.LEVELS[level.number - 2];
      assert.notDeepEqual(exampleSize, sizeOf(previous.source), `level ${level.number} left size should change`);
      assert.notDeepEqual(puzzleSize, sizeOf(previous.puzzle), `level ${level.number} right size should change`);
    }
  }

  for (let tier = 0; tier < 5; tier += 1) {
    const expectedPieces = tier + 1;
    for (const level of game.LEVELS.slice(tier * 40, (tier + 1) * 40)) {
      assert.equal(pieceCount(level.source), expectedPieces, `level ${level.number} example`);
      assert.equal(pieceCount(level.puzzle), expectedPieces, `level ${level.number} puzzle`);
    }
  }
});

test("matrix sizes include small, square, and rectangular presets", () => {
  const allSizes = game.LEVELS.flatMap(level => [sizeOf(level.source), sizeOf(level.puzzle)]);
  assert.ok(allSizes.some(size => sameSize(size, [2, 2])));
  assert.ok(allSizes.some(size => sameSize(size, [5, 5])));
  assert.ok(allSizes.some(size => sameSize(size, [7, 7])));
  assert.ok(allSizes.some(([rows, columns]) => rows !== columns));
});

test("transform combinations unlock at the requested level milestones", () => {
  const combinationCounts = game.LEVELS.map(level => level.rule.length);
  assert.ok(combinationCounts.slice(0, 10).every(count => count === 1));
  assert.ok(combinationCounts.slice(10, 30).every(count => count <= 2));
  assert.ok(combinationCounts.slice(10, 30).some(count => count === 2));
  assert.ok(combinationCounts.slice(30, 69).every(count => count <= 3));
  assert.ok(combinationCounts.slice(30, 69).some(count => count === 3));
});

test("every generated transformation preserves all tiles within its own matrix", () => {
  for (const level of game.LEVELS) {
    for (const [before, after, pieces, rows, columns] of [
      [level.source, level.example, level.sourcePieces, level.exampleRows, level.exampleColumns],
      [level.puzzle, level.answer, level.puzzlePieces, level.puzzleRows, level.puzzleColumns]
    ]) {
      const transformed = level.mode === "wholeMatrix"
        ? game.applyRule(before, level.rule)
        : game.applyTileRules(pieces, level.tileRules, rows, columns, level.allowOverlap);
      assert.equal(after.length, before.length);
      assert.ok(after.every(row => row.length === before[0].length));
      assert.deepEqual(transformed, after, `level ${level.number}`);
      if (!level.allowOverlap) assert.equal(tileCount(before), tileCount(after), `level ${level.number}`);
    }
  }
});

test("level 70 onward gives every tile a different transformation without overlaps before level 90", () => {
  for (const level of game.LEVELS.slice(69, 89)) {
    assert.equal(level.mode, "perTile");
    assert.equal(level.allowOverlap, false);
    assert.equal(level.tileRules.length, pieceCount(level.source));
    const signatures = level.tileRules.map(rule => JSON.stringify(rule));
    assert.equal(new Set(signatures).size, signatures.length, `level ${level.number}`);
    assert.equal(tileCount(level.example), tileCount(level.source), `level ${level.number} example`);
    assert.equal(tileCount(level.answer), tileCount(level.puzzle), `level ${level.number} puzzle`);
  }
});

test("level 90 onward permits overlap and combines component colors from the palette", () => {
  const level90 = game.LEVELS[89];
  assert.equal(level90.allowOverlap, true);
  assert.ok(tileCount(level90.example) < level90.sourcePieces.length * 4);
  assert.ok(level90.example.flat().includes("green"), "level 90 should visibly mix blue and yellow");
  const overlappingLevels = game.LEVELS.slice(89).filter(level =>
    tileCount(level.example) < level.sourcePieces.length * 4
      || tileCount(level.answer) < level.puzzlePieces.length * 4);
  assert.ok(overlappingLevels.length > 0);

  const pieces = [
    { color: "red", shape: "O", top: 0, left: 0 },
    { color: "blue", shape: "O", top: 0, left: 0 }
  ];
  const identityRules = [{ type: "shift", dx: 0, dy: 0 }, { type: "shift", dx: 0, dy: 0 }];
  assert.deepEqual(game.applyTileRules(pieces, identityRules, 2, 2, true), [
    ["purple", "purple"],
    ["purple", "purple"]
  ]);
  assert.throws(() => game.applyTileRules(pieces, identityRules, 2, 2), /overlap/);
  assert.equal(game.mixColors("red", "blue"), "purple");
  assert.equal(game.mixColors("blue", "yellow"), "green");
  assert.equal(game.mixColors("red", "yellow"), "orange");
  assert.equal(game.mixColors("orange", "blue"), "brown");
  assert.throws(() => game.mixColors("red", "unknown"), /Unknown tile color/);
  for (const first of Object.keys(game.COLORS)) {
    for (const second of Object.keys(game.COLORS)) {
      assert.ok(game.COLORS[game.mixColors(first, second)], `${first} + ${second} should use a palette color`);
    }
  }
});

test("horizontal and vertical mirrors flip the expected axis", () => {
  const grid = makeGrid(["ab..", "c...", "....", "...."]);
  assert.deepEqual(printable(game.applyRule(grid, { type: "mirrorH" })), ["..ba", "...c", "....", "...."]);
  assert.deepEqual(printable(game.applyRule(grid, { type: "mirrorV" })), ["....", "....", "c...", "ab.."]);
});

test("shifts move tiles without wrapping around the board", () => {
  const grid = makeGrid(["a...", ".b..", "....", "...."]);
  assert.deepEqual(printable(game.applyRule(grid, { type: "shift", dx: 1, dy: 1 })), ["....", ".a..", "..b.", "...."]);
  assert.deepEqual(printable(game.applyRule(grid, { type: "shift", dx: -1, dy: 0 })), ["....", "b...", "....", "...."]);
});

test("gravity packs each column at the bottom and keeps tile order", () => {
  const grid = makeGrid(["a.b", "...", "c..", "..."]);
  assert.deepEqual(printable(game.applyRule(grid, { type: "gravity" })), ["...", "...", "a..", "c.b"]);
});

test("color mappings and composed transformations apply in order", () => {
  const grid = [
    ["red", "yellow", null, null],
    [null, "purple", null, null],
    [null, null, null, null],
    [null, null, null, null]
  ];
  const result = game.applyRule(grid, [
    { type: "recolor", map: { red: "blue", yellow: "green" } },
    { type: "mirrorH" }
  ]);
  assert.deepEqual(result, [
    [null, null, "green", "blue"],
    [null, null, "purple", null],
    [null, null, null, null],
    [null, null, null, null]
  ]);
  assert.equal(game.describeRule([{ type: "mirrorH" }, { type: "recolor", map: { red: "blue" } }]), "Mirror left to right, then Change red to blue");
  assert.throws(() => game.applyRule(grid, { type: "recolor", map: { red: "unknown" } }), /Unknown tile color mapping/);
});

test("answer checking compares both occupied squares and their colors", () => {
  const expected = makeGrid(["a...", ".b..", "....", "...."]);
  assert.equal(game.isCorrect(expected, makeGrid(["a...", ".b..", "....", "...."])), true);
  assert.equal(game.isCorrect(expected, makeGrid(["a...", ".c..", "....", "...."])), false);
  assert.equal(game.isCorrect(expected, makeGrid(["a...", "....", "....", "...."])), false);
});

test("piece placement rejects overlaps and out-of-board tiles", () => {
  assert.throws(() => game.buildGrid([["red", "O", 0, 0], ["blue", "O", 1, 1]], 3, 3), /overlaps/);
  assert.throws(() => game.buildGrid([["red", "I", 1, 0]], 4, 4), /outside/);
});
