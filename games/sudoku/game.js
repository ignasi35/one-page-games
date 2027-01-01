(function (root, factory) {
  const game = factory();
  if (typeof module === "object" && module.exports) module.exports = game;
  else root.SudokuGame = game;
  if (typeof document !== "undefined" && document.getElementById("sudokuBoard")) game.start();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SIZE = 9;
  const BOX_SIZE = 3;
  const DIGITS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const SETTINGS_STORAGE_KEY = "sudoku-settings-v1";
  const MODES = Object.freeze({ traditional: true, fast: true });
  const DIFFICULTIES = Object.freeze({
    easy: Object.freeze({ label: "Easy", targetClues: 42 }),
    medium: Object.freeze({ label: "Medium", targetClues: 35 }),
    hard: Object.freeze({ label: "Hard", targetClues: 29 })
  });

  function parsePreferences(serialized) {
    const defaults = { mode: "traditional", difficulty: "easy", warning: "" };
    if (serialized === null) return defaults;

    let preferences;
    try {
      preferences = JSON.parse(serialized);
    } catch (error) {
      if (error instanceof SyntaxError) {
        return { ...defaults, warning: "Saved Sudoku choices could not be read." };
      }
      throw error;
    }

    if (!preferences || !Object.hasOwn(MODES, preferences.mode)
        || !Object.hasOwn(DIFFICULTIES, preferences.difficulty)) {
      return { ...defaults, warning: "Saved Sudoku choices were invalid." };
    }
    return { mode: preferences.mode, difficulty: preferences.difficulty, warning: "" };
  }

  function isStorageError(error) {
    return error && (error.name === "SecurityError" || error.name === "QuotaExceededError");
  }

  function readPreferences() {
    try {
      return parsePreferences(window.localStorage.getItem(SETTINGS_STORAGE_KEY));
    } catch (error) {
      if (isStorageError(error)) {
        return {
          mode: "traditional",
          difficulty: "easy",
          warning: "Saved Sudoku choices are unavailable in this browser."
        };
      }
      throw error;
    }
  }

  function writePreferences(mode, difficulty) {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ mode, difficulty }));
      return "";
    } catch (error) {
      if (!isStorageError(error)) throw error;
      return "Your choices will not be remembered on this device.";
    }
  }

  function shuffle(items, random) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
    }
    return result;
  }

  function shuffledGroups(random) {
    return shuffle([0, 1, 2], random).flatMap(group =>
      shuffle([0, 1, 2], random).map(offset => group * BOX_SIZE + offset));
  }

  function createSolvedBoard(random = Math.random) {
    const rows = shuffledGroups(random);
    const columns = shuffledGroups(random);
    const digits = shuffle(DIGITS, random);
    const pattern = (row, column) => (BOX_SIZE * (row % BOX_SIZE) + Math.floor(row / BOX_SIZE) + column) % SIZE;

    return rows.map(row => columns.map(column => digits[pattern(row, column)]));
  }

  function isValidBoard(board) {
    if (!Array.isArray(board) || board.length !== SIZE
        || board.some(row => !Array.isArray(row) || row.length !== SIZE)) return false;

    for (let index = 0; index < SIZE; index += 1) {
      const rowValues = board[index].filter(value => value !== null);
      const columnValues = board.map(row => row[index]).filter(value => value !== null);
      if (rowValues.some(value => !Number.isInteger(value) || value < 1 || value > 9)
          || columnValues.some(value => !Number.isInteger(value) || value < 1 || value > 9)
          || new Set(rowValues).size !== rowValues.length
          || new Set(columnValues).size !== columnValues.length) return false;
    }

    for (let boxRow = 0; boxRow < SIZE; boxRow += BOX_SIZE) {
      for (let boxColumn = 0; boxColumn < SIZE; boxColumn += BOX_SIZE) {
        const values = [];
        for (let row = boxRow; row < boxRow + BOX_SIZE; row += 1) {
          for (let column = boxColumn; column < boxColumn + BOX_SIZE; column += 1) {
            if (board[row][column] !== null) values.push(board[row][column]);
          }
        }
        if (new Set(values).size !== values.length) return false;
      }
    }

    return true;
  }

  function findCandidates(board, row, column) {
    const used = new Set();
    for (let index = 0; index < SIZE; index += 1) {
      used.add(board[row][index]);
      used.add(board[index][column]);
    }
    const boxRow = Math.floor(row / BOX_SIZE) * BOX_SIZE;
    const boxColumn = Math.floor(column / BOX_SIZE) * BOX_SIZE;
    for (let boxY = boxRow; boxY < boxRow + BOX_SIZE; boxY += 1) {
      for (let boxX = boxColumn; boxX < boxColumn + BOX_SIZE; boxX += 1) {
        used.add(board[boxY][boxX]);
      }
    }
    return DIGITS.filter(digit => !used.has(digit));
  }

  function countSolutions(board, limit = 2) {
    if (!isValidBoard(board)) return 0;
    const working = board.map(row => [...row]);

    function search() {
      let bestCell = null;
      let bestCandidates = null;
      for (let row = 0; row < SIZE; row += 1) {
        for (let column = 0; column < SIZE; column += 1) {
          if (working[row][column] !== null) continue;
          const candidates = findCandidates(working, row, column);
          if (candidates.length === 0) return 0;
          if (bestCandidates === null || candidates.length < bestCandidates.length) {
            bestCell = [row, column];
            bestCandidates = candidates;
            if (candidates.length === 1) break;
          }
        }
        if (bestCandidates?.length === 1) break;
      }

      if (bestCell === null) return 1;
      const [row, column] = bestCell;
      let solutions = 0;
      for (const digit of bestCandidates) {
        working[row][column] = digit;
        solutions += search();
        working[row][column] = null;
        if (solutions >= limit) return solutions;
      }
      return solutions;
    }

    return search();
  }

  function countClues(board) {
    return board.flat().filter(value => value !== null).length;
  }

  function generateForDifficulty(difficulty, random) {
    const solution = createSolvedBoard(random);
    const puzzle = solution.map(row => [...row]);
    const cells = shuffle(Array.from({ length: SIZE * SIZE }, (_, index) => index), random);
    const targetClues = DIFFICULTIES[difficulty].targetClues;

    for (const cell of cells) {
      if (countClues(puzzle) <= targetClues) break;
      const row = Math.floor(cell / SIZE);
      const column = cell % SIZE;
      puzzle[row][column] = null;
      if (countSolutions(puzzle) !== 1) puzzle[row][column] = solution[row][column];
    }

    return { puzzle, solution, difficulty, clues: countClues(puzzle) };
  }

  function generateEasyPuzzle(random = Math.random) {
    return generateForDifficulty("easy", random);
  }

  function generateMediumPuzzle(random = Math.random) {
    return generateForDifficulty("medium", random);
  }

  function generateHardPuzzle(random = Math.random) {
    return generateForDifficulty("hard", random);
  }

  function generatePuzzle(difficulty, random = Math.random) {
    if (!Object.hasOwn(DIFFICULTIES, difficulty)) {
      throw new RangeError(`Unknown Sudoku difficulty: ${difficulty}`);
    }
    if (typeof random !== "function") throw new TypeError("Random source must be a function");
    const generators = {
      easy: generateEasyPuzzle,
      medium: generateMediumPuzzle,
      hard: generateHardPuzzle
    };
    return generators[difficulty](random);
  }

  function isSolvedCorrectly(board, solution) {
    return isValidBoard(board)
      && Array.isArray(solution)
      && board.every((row, rowIndex) => row.every((value, columnIndex) => value === solution[rowIndex][columnIndex]));
  }

  function start() {
    const setupScreen = document.getElementById("setupScreen");
    const gameScreen = document.getElementById("gameScreen");
    const setupForm = document.getElementById("setupForm");
    const gameModeElement = document.getElementById("gameMode");
    const boardElement = document.getElementById("sudokuBoard");
    const difficultyElement = document.getElementById("difficulty");
    const generateButton = document.getElementById("generateButton");
    const settingsButton = document.getElementById("settingsButton");
    const modeBadge = document.getElementById("modeBadge");
    const modeDescription = document.getElementById("modeDescription");
    const settingsNotice = document.getElementById("settingsNotice");
    const numberPad = document.getElementById("numberPad");
    const eraseButton = document.getElementById("eraseButton");
    const statusElement = document.getElementById("status");
    const puzzleTitle = document.getElementById("puzzleTitle");
    let puzzle = null;
    let solution = null;
    let playerBoard = null;
    let selectedCell = null;
    let activeMode = "traditional";

    function setStatus(message, kind = "") {
      statusElement.textContent = message;
      statusElement.dataset.kind = kind;
    }

    function updateModeDescription() {
      modeDescription.textContent = gameModeElement.value === "fast"
        ? "Fast mode highlights matching numbers, related cells, and conflicts as you play."
        : "Traditional play, without visual hints or conflict highlights.";
    }

    function saveFormPreferences() {
      const warning = writePreferences(gameModeElement.value, difficultyElement.value);
      settingsNotice.textContent = warning;
      settingsNotice.hidden = !warning;
    }

    function conflictingCells() {
      const conflicts = new Set();
      if (!playerBoard) return conflicts;
      for (let firstRow = 0; firstRow < SIZE; firstRow += 1) {
        for (let firstColumn = 0; firstColumn < SIZE; firstColumn += 1) {
          const value = playerBoard[firstRow][firstColumn];
          if (value === null) continue;
          for (let secondRow = firstRow; secondRow < SIZE; secondRow += 1) {
            for (let secondColumn = 0; secondColumn < SIZE; secondColumn += 1) {
              if (firstRow === secondRow && secondColumn <= firstColumn) continue;
              if (playerBoard[secondRow][secondColumn] !== value) continue;
              const sameRow = firstRow === secondRow;
              const sameColumn = firstColumn === secondColumn;
              const sameBox = Math.floor(firstRow / BOX_SIZE) === Math.floor(secondRow / BOX_SIZE)
                && Math.floor(firstColumn / BOX_SIZE) === Math.floor(secondColumn / BOX_SIZE);
              if (sameRow || sameColumn || sameBox) {
                conflicts.add(firstRow * SIZE + firstColumn);
                conflicts.add(secondRow * SIZE + secondColumn);
              }
            }
          }
        }
      }
      return conflicts;
    }

    function updateBoard() {
      const assisted = activeMode === "fast";
      const conflicts = assisted ? conflictingCells() : new Set();
      const selectedValue = assisted && selectedCell
        ? playerBoard[selectedCell.row][selectedCell.column]
        : null;
      for (let index = 0; index < boardElement.children.length; index += 1) {
        const cell = boardElement.children[index];
        const row = Math.floor(index / SIZE);
        const column = index % SIZE;
        const value = playerBoard ? playerBoard[row][column] : null;
        const isGiven = Boolean(puzzle && puzzle[row][column] !== null);
        const isSelected = Boolean(selectedCell && selectedCell.row === row && selectedCell.column === column);
        cell.textContent = value === null ? "" : String(value);
        cell.dataset.value = value === null ? "" : String(value);
        cell.classList.toggle("given", isGiven);
        cell.classList.toggle("in-peer", assisted && Boolean(selectedCell
          && (selectedCell.row === row || selectedCell.column === column
            || (Math.floor(selectedCell.row / BOX_SIZE) === Math.floor(row / BOX_SIZE)
              && Math.floor(selectedCell.column / BOX_SIZE) === Math.floor(column / BOX_SIZE)))));
        cell.classList.toggle("same-value", assisted && selectedValue !== null && value === selectedValue);
        cell.classList.toggle("selected", isSelected);
        cell.classList.toggle("conflict", assisted && conflicts.has(index));
        cell.setAttribute("aria-selected", String(isSelected));
        cell.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}, ${isGiven ? "given " : ""}${value === null ? "empty" : value}`);
      }
    }

    function renderBoard() {
      boardElement.replaceChildren();
      for (let index = 0; index < SIZE * SIZE; index += 1) {
        const row = Math.floor(index / SIZE);
        const column = index % SIZE;
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.dataset.row = String(row);
        cell.dataset.column = String(column);
        cell.setAttribute("role", "gridcell");
        cell.disabled = !playerBoard;
        if (column === 2 || column === 5) cell.classList.add("box-right");
        if (row === 2 || row === 5) cell.classList.add("box-bottom");
        boardElement.append(cell);
      }
      updateBoard();
    }

    function selectCell(row, column) {
      selectedCell = { row, column };
      updateBoard();
    }

    function checkCompletion() {
      if (playerBoard.flat().some(value => value === null)) return false;
      if (isSolvedCorrectly(playerBoard, solution)) {
        puzzleTitle.textContent = "Puzzle complete!";
        setStatus("🎉 Fantastic! You solved the Sudoku.", "success");
      } else {
        setStatus(activeMode === "fast"
          ? "Not solved yet. Check the highlighted conflicts and try again."
          : "The board is not solved yet. Keep working on your puzzle.", "error");
      }
      return true;
    }

    function enterDigit(digit) {
      if (!playerBoard || !selectedCell) {
        setStatus("Select an empty square first.", "warning");
        return;
      }
      const { row, column } = selectedCell;
      if (puzzle[row][column] !== null) {
        setStatus("That number is a clue. Choose an empty square.", "warning");
        return;
      }
      playerBoard[row][column] = digit;
      updateBoard();
      if (!checkCompletion()) setStatus(`Entered ${digit}. Keep going.`);
    }

    function eraseSelected() {
      if (!playerBoard || !selectedCell) {
        setStatus("Select an empty square first.", "warning");
        return;
      }
      const { row, column } = selectedCell;
      if (puzzle[row][column] !== null) {
        setStatus("Clue numbers cannot be erased.", "warning");
        return;
      }
      playerBoard[row][column] = null;
      updateBoard();
      setStatus("Square cleared.");
    }

    function generate() {
      const difficulty = difficultyElement.value;
      activeMode = gameModeElement.value;
      saveFormPreferences();
      const generated = generatePuzzle(difficulty);
      puzzle = generated.puzzle.map(row => [...row]);
      solution = generated.solution;
      playerBoard = puzzle.map(row => [...row]);
      selectedCell = null;
      const modeLabel = activeMode === "fast" ? "Sudoku Fast" : "Traditional";
      modeBadge.textContent = `${modeLabel.toUpperCase()} · ${DIFFICULTIES[difficulty].label.toUpperCase()}`;
      puzzleTitle.textContent = `${modeLabel} · ${DIFFICULTIES[difficulty].label}`;
      generateButton.textContent = "New puzzle";
      numberPad.querySelectorAll("[data-number]").forEach(button => { button.disabled = false; });
      eraseButton.disabled = false;
      setupScreen.hidden = true;
      gameScreen.hidden = false;
      renderBoard();
      setStatus(`${DIFFICULTIES[difficulty].label} puzzle ready · ${generated.clues} clues. Select a square to begin.`);
    }

    boardElement.addEventListener("click", event => {
      const cell = event.target.closest("[data-row]");
      if (!cell || !playerBoard) return;
      selectCell(Number(cell.dataset.row), Number(cell.dataset.column));
      const { row, column } = selectedCell;
      setStatus(puzzle[row][column] === null
        ? `Row ${row + 1}, column ${column + 1} selected.`
        : `Row ${row + 1}, column ${column + 1} is a clue.`);
    });

    numberPad.addEventListener("click", event => {
      const button = event.target.closest("[data-number]");
      if (button) enterDigit(Number(button.dataset.number));
    });
    eraseButton.addEventListener("click", eraseSelected);
    generateButton.addEventListener("click", generate);
    setupForm.addEventListener("submit", event => {
      event.preventDefault();
      generate();
    });
    settingsButton.addEventListener("click", () => {
      gameScreen.hidden = true;
      setupScreen.hidden = false;
    });
    gameModeElement.addEventListener("change", () => {
      updateModeDescription();
      saveFormPreferences();
    });
    difficultyElement.addEventListener("change", saveFormPreferences);

    document.addEventListener("keydown", event => {
      if (event.target.closest("input, select, textarea")) return;
      if (/^[1-9]$/.test(event.key)) {
        event.preventDefault();
        enterDigit(Number(event.key));
      } else if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        eraseSelected();
      } else if (selectedCell && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        const shifts = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
        const [rowShift, columnShift] = shifts[event.key];
        const row = Math.max(0, Math.min(SIZE - 1, selectedCell.row + rowShift));
        const column = Math.max(0, Math.min(SIZE - 1, selectedCell.column + columnShift));
        selectCell(row, column);
      }
    });

    const savedPreferences = readPreferences();
    gameModeElement.value = savedPreferences.mode;
    difficultyElement.value = savedPreferences.difficulty;
    updateModeDescription();
    settingsNotice.textContent = savedPreferences.warning;
    settingsNotice.hidden = !savedPreferences.warning;
    renderBoard();
  }

  return {
    SIZE,
    parsePreferences,
    DIFFICULTIES,
    createSolvedBoard,
    isValidBoard,
    countSolutions,
    generateEasyPuzzle,
    generateMediumPuzzle,
    generateHardPuzzle,
    generatePuzzle,
    isSolvedCorrectly,
    start
  };
}));
