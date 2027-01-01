const assert = require("node:assert/strict");
const test = require("node:test");
const sudoku = require("./game.js");

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test("saved setup choices include valid mode, difficulty, and language", () => {
  assert.deepEqual(sudoku.parsePreferences(null), {
    mode: "traditional",
    difficulty: "easy",
    language: "ca",
    warning: ""
  });
  assert.deepEqual(sudoku.parsePreferences(JSON.stringify({ mode: "fast", difficulty: "hard" })), {
    mode: "fast",
    difficulty: "hard",
    language: "ca",
    warning: ""
  });
  assert.deepEqual(sudoku.parsePreferences(JSON.stringify({ mode: "fast", difficulty: "hardest", language: "en" })), {
    mode: "fast",
    difficulty: "hardest",
    language: "en",
    warning: ""
  });
  assert.ok(sudoku.parsePreferences("{").warning);
  assert.ok(sudoku.parsePreferences(JSON.stringify({ mode: "expert", difficulty: "hard" })).warning);
  assert.ok(sudoku.parsePreferences(JSON.stringify({ mode: "fast", difficulty: "impossible" })).warning);
  assert.ok(sudoku.parsePreferences(JSON.stringify({ mode: "fast", difficulty: "hard", language: "es" })).warning);
});

test("solved boards contain every digit once in each row, column, and box", () => {
  const board = sudoku.createSolvedBoard(seededRandom(12345));
  assert.equal(sudoku.isValidBoard(board), true);
  assert.equal(board.flat().length, 81);
  assert.ok(board.every(row => [...row].sort().join("") === "123456789"));
});

test("each difficulty generator creates a valid puzzle with exactly one solution", () => {
  for (const [difficulty, seed] of [
    ["easy", 1],
    ["medium", 2],
    ["hard", 3],
    ["harder", 4],
    ["hardest", 5]
  ]) {
    const generated = sudoku.generatePuzzle(difficulty, seededRandom(seed));
    assert.equal(generated.difficulty, difficulty);
    assert.equal(sudoku.isValidBoard(generated.solution), true);
    assert.equal(sudoku.isValidBoard(generated.puzzle), true);
    assert.equal(sudoku.countSolutions(generated.puzzle), 1, `${difficulty} puzzle should be unique`);
    assert.equal(generated.clues, generated.puzzle.flat().filter(value => value !== null).length);
    assert.equal(generated.clues, sudoku.DIFFICULTIES[difficulty].targetClues);
    assert.ok(generated.puzzle.every((row, rowIndex) =>
      row.every((value, columnIndex) => value === null || value === generated.solution[rowIndex][columnIndex])));
  }
});

test("difficulty generators produce increasingly sparse puzzles", () => {
  const easy = sudoku.generateEasyPuzzle(seededRandom(111)).clues;
  const medium = sudoku.generateMediumPuzzle(seededRandom(222)).clues;
  const hard = sudoku.generateHardPuzzle(seededRandom(333)).clues;
  const harder = sudoku.generateHarderPuzzle(seededRandom(444)).clues;
  const hardest = sudoku.generateHardestPuzzle(seededRandom(555)).clues;
  assert.ok(easy > medium && medium > hard && hard > harder && harder > hardest);
});

test("puzzle input validation rejects duplicate values and unknown difficulties", () => {
  const invalid = Array.from({ length: 9 }, () => Array(9).fill(null));
  invalid[0][0] = 4;
  invalid[0][1] = 4;
  assert.equal(sudoku.isValidBoard(invalid), false);
  assert.equal(sudoku.countSolutions(invalid), 0);
  assert.throws(() => sudoku.generatePuzzle("expert"), /Unknown Sudoku difficulty/);
});

test("completion requires a valid full solution", () => {
  const solution = sudoku.createSolvedBoard(seededRandom(9876));
  const incomplete = solution.map(row => [...row]);
  incomplete[0][0] = null;
  assert.equal(sudoku.isSolvedCorrectly(incomplete, solution), false);
  assert.equal(sudoku.isSolvedCorrectly(solution, solution), true);
});

test("draft candidates toggle independently and allow multiple notes per cell", () => {
  const drafts = new Set();
  assert.equal(sudoku.toggleDraft(drafts, 2), true);
  assert.equal(sudoku.toggleDraft(drafts, 7), true);
  assert.equal(sudoku.toggleDraft(drafts, 2), false);
  assert.deepEqual([...drafts], [7]);
  assert.throws(() => sudoku.toggleDraft(drafts, 10), /between 1 and 9/);
});
