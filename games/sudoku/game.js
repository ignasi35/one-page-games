(function (root, factory) {
  const game = factory();
  if (typeof module === "object" && module.exports) module.exports = game;
  else root.SudokuGame = game;
  if (typeof document !== "undefined" && document.getElementById("sudokuBoard")) game.start();
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const SIZE = 9;
  const BOX_SIZE = 3;
  const HARDEST_ATTEMPT_LIMIT = 16;
  const DIGITS = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const SETTINGS_STORAGE_KEY = "sudoku-settings-v1";
  const LANGUAGE_STORAGE_KEY = "one-page-games-language";
  const MODES = Object.freeze({ traditional: true, fast: true });
  const LANGUAGES = Object.freeze({ ca: true, en: true });
  const DIFFICULTIES = Object.freeze({
    easy: Object.freeze({ label: "Easy", targetClues: 42 }),
    medium: Object.freeze({ label: "Medium", targetClues: 35 }),
    hard: Object.freeze({ label: "Hard", targetClues: 29 }),
    harder: Object.freeze({ label: "Harder", targetClues: 26 }),
    hardest: Object.freeze({ label: "HARDEST", targetClues: 23 })
  });
  const TRANSLATIONS = Object.freeze({
    ca: Object.freeze({
      pageTitle: "Sudoku",
      backToGames: "Torna als jocs",
      gamesLabel: "Jocs",
      eyebrow: "REPTE NUMÈRIC",
      chooseGame: "TRIA EL TEU JOC",
      setupHeading: "Preparat per al Sudoku?",
      setupIntro: "Tria un estil i una dificultat, i genera el teu trencaclosques.",
      languageLabel: "Idioma",
      languageAria: "Tria l'idioma de la interfície",
      gameStyleLabel: "Estil de joc",
      gameStyleAria: "Tria l'estil de joc",
      difficultyLabel: "Dificultat",
      difficultyAria: "Tria la dificultat del Sudoku",
      modeTraditional: "Tradicional",
      modeFast: "Sudoku ràpid",
      difficultyEasy: "Fàcil",
      difficultyMedium: "Mitjà",
      difficultyHard: "Difícil",
      difficultyHarder: "Més difícil",
      difficultyHardest: "MÀXIM",
      generate: "GENERA",
      traditionalDescription: "Mode clàssic, sense pistes visuals ni avisos de conflicte.",
      fastDescription: "Ràpid: ressalta números iguals i conflictes en ambre mentre jugues.",
      settings: "Opcions",
      newPuzzle: "Nou trencaclosques",
      boardLabel: "Tauler de Sudoku",
      controlsLabel: "Controls del Sudoku",
      instructionsTitle: "A punt per jugar?",
      puzzleComplete: "Trencaclosques resolt!",
      instructions: "Completa cada fila, columna i quadrat de 3 × 3 amb els números de l'1 al 9.",
      chooseNumber: "Tria un número",
      enterNumber: "Introdueix el número {number}",
      draftToggleAria: "Activa o desactiva el mode d'esborrany",
      draftOn: "Esborrany: activat",
      draftOff: "Esborrany: desactivat",
      eraseSelected: "Esborra la casella",
      clearDrafts: "Esborra esborranys",
      generateBegin: "Genera un trencaclosques per començar.",
      keyboardHint: "Consell: selecciona una casella i fes servir les tecles numèriques.",
      statusReady: "{difficulty}: trencaclosques llest · {clues} números inicials. Selecciona una casella per començar.",
      selectEmpty: "Selecciona primer una casella buida.",
      clueNumber: "Aquest número és una pista. Tria una casella buida.",
      eraseAnswerForDraft: "Esborra la resposta abans d'afegir esborranys.",
      draftAdded: "Esborrany {number} afegit.",
      draftRemoved: "Esborrany {number} eliminat.",
      entered: "Número {number} introduït. Continua jugant.",
      notSolvedFast: "Encara no està resolt. Revisa els conflictes ressaltats.",
      notSolved: "El tauler encara no està resolt. Continua amb el trencaclosques.",
      draftsCleared: "Esborranys esborrats.",
      turnOffDraft: "Desactiva el mode d'esborrany per esborrar una resposta.",
      clueCannotErase: "Les pistes no es poden esborrar.",
      squareCleared: "Casella esborrada.",
      solved: "🎉 Fantàstic! Has resolt el Sudoku.",
      draftModeOn: "Mode d'esborrany activat. Tria possibles candidats per a aquesta casella.",
      draftModeOff: "Mode d'esborrany desactivat.",
      selectedCell: "Fila {row}, columna {column} seleccionada.",
      selectedClue: "Fila {row}, columna {column}: és una pista.",
      cellLabel: "Fila {row}, columna {column}, {given}{value}{draft}",
      given: "pista ",
      empty: "buida",
      draftNotes: ", esborranys {numbers}",
      savedChoicesUnreadable: "No s'han pogut llegir les opcions desades.",
      savedChoicesInvalid: "Les opcions de Sudoku desades no són vàlides.",
      savedChoicesUnavailable: "Les opcions desades no estan disponibles en aquest navegador.",
      choicesNotRemembered: "Les opcions no es desaran en aquest dispositiu."
    }),
    en: Object.freeze({
      pageTitle: "Sudoku",
      backToGames: "Back to games",
      gamesLabel: "Games",
      eyebrow: "NUMBER PUZZLE",
      chooseGame: "CHOOSE YOUR GAME",
      setupHeading: "Ready for Sudoku?",
      setupIntro: "Pick a style and difficulty, then generate your puzzle.",
      languageLabel: "Language",
      languageAria: "Choose interface language",
      gameStyleLabel: "Game style",
      gameStyleAria: "Choose game style",
      difficultyLabel: "Difficulty",
      difficultyAria: "Choose Sudoku difficulty",
      modeTraditional: "Traditional",
      modeFast: "Sudoku Fast",
      difficultyEasy: "Easy",
      difficultyMedium: "Medium",
      difficultyHard: "Hard",
      difficultyHarder: "Harder",
      difficultyHardest: "HARDEST",
      generate: "GENERATE",
      traditionalDescription: "Classic play, without visual hints or conflict highlights.",
      fastDescription: "Fast highlights matching numbers and conflicts in amber as you play.",
      settings: "Settings",
      newPuzzle: "New puzzle",
      boardLabel: "Sudoku board",
      controlsLabel: "Sudoku controls",
      instructionsTitle: "Ready to play?",
      puzzleComplete: "Puzzle complete!",
      instructions: "Fill every row, column, and 3 × 3 square with the numbers 1 through 9.",
      chooseNumber: "Choose a number",
      enterNumber: "Enter number {number}",
      draftToggleAria: "Toggle draft mode",
      draftOn: "Draft: on",
      draftOff: "Draft: off",
      eraseSelected: "Erase selected",
      clearDrafts: "Clear drafts",
      generateBegin: "Generate a puzzle to begin.",
      keyboardHint: "Tip: select a square and use the number keys.",
      statusReady: "{difficulty} puzzle ready · {clues} clues. Select a square to begin.",
      selectEmpty: "Select an empty square first.",
      clueNumber: "That number is a clue. Choose an empty square.",
      eraseAnswerForDraft: "Erase the answer before adding draft notes.",
      draftAdded: "Draft {number} added.",
      draftRemoved: "Draft {number} removed.",
      entered: "Entered {number}. Keep going.",
      notSolvedFast: "Not solved yet. Check the highlighted conflicts.",
      notSolved: "The board is not solved yet. Keep working on your puzzle.",
      draftsCleared: "Draft notes cleared.",
      turnOffDraft: "Turn off draft mode to erase an answer.",
      clueCannotErase: "Clue numbers cannot be erased.",
      squareCleared: "Square cleared.",
      solved: "🎉 Fantastic! You solved the Sudoku.",
      draftModeOn: "Draft mode on. Add possible candidates for this square.",
      draftModeOff: "Draft mode off.",
      selectedCell: "Row {row}, column {column} selected.",
      selectedClue: "Row {row}, column {column} is a clue.",
      cellLabel: "Row {row}, column {column}, {given}{value}{draft}",
      given: "given ",
      empty: "empty",
      draftNotes: ", draft notes {numbers}",
      savedChoicesUnreadable: "Saved Sudoku choices could not be read.",
      savedChoicesInvalid: "Saved Sudoku choices are invalid.",
      savedChoicesUnavailable: "Saved choices are unavailable in this browser.",
      choicesNotRemembered: "Your choices will not be remembered on this device."
    })
  });

  function parsePreferences(serialized) {
    const defaults = { mode: "traditional", difficulty: "easy", language: "ca", warning: "" };
    if (serialized === null) return defaults;

    let preferences;
    try {
      preferences = JSON.parse(serialized);
    } catch (error) {
      if (error instanceof SyntaxError) {
        return { ...defaults, warning: "savedChoicesUnreadable" };
      }
      throw error;
    }

    if (!preferences || !Object.hasOwn(MODES, preferences.mode)
        || !Object.hasOwn(DIFFICULTIES, preferences.difficulty)
        || !Object.hasOwn(LANGUAGES, preferences.language === undefined ? "ca" : preferences.language)) {
      return { ...defaults, warning: "savedChoicesInvalid" };
    }
    return {
      mode: preferences.mode,
      difficulty: preferences.difficulty,
      language: preferences.language === undefined ? "ca" : preferences.language,
      warning: ""
    };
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
          language: "ca",
          warning: "savedChoicesUnavailable"
        };
      }
      throw error;
    }
  }

  function writePreferences(mode, difficulty, language) {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ mode, difficulty, language }));
      return "";
    } catch (error) {
      if (!isStorageError(error)) throw error;
      return "choicesNotRemembered";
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
    const targetClues = DIFFICULTIES[difficulty].targetClues;
    const attemptLimit = difficulty === "hardest" ? HARDEST_ATTEMPT_LIMIT : 1;
    let bestPuzzle = null;

    for (let attempt = 0; attempt < attemptLimit; attempt += 1) {
      const solution = createSolvedBoard(random);
      const puzzle = solution.map(row => [...row]);
      const cells = shuffle(Array.from({ length: SIZE * SIZE }, (_, index) => index), random);

      for (const cell of cells) {
        if (countClues(puzzle) <= targetClues) break;
        const row = Math.floor(cell / SIZE);
        const column = cell % SIZE;
        puzzle[row][column] = null;
        if (countSolutions(puzzle) !== 1) puzzle[row][column] = solution[row][column];
      }

      const candidate = { puzzle, solution, difficulty, clues: countClues(puzzle) };
      if (!bestPuzzle || candidate.clues < bestPuzzle.clues) bestPuzzle = candidate;
      if (candidate.clues === targetClues) return candidate;
    }

    return bestPuzzle;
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

  function generateHarderPuzzle(random = Math.random) {
    return generateForDifficulty("harder", random);
  }

  function generateHardestPuzzle(random = Math.random) {
    return generateForDifficulty("hardest", random);
  }

  function generatePuzzle(difficulty, random = Math.random) {
    if (!Object.hasOwn(DIFFICULTIES, difficulty)) {
      throw new RangeError(`Unknown Sudoku difficulty: ${difficulty}`);
    }
    if (typeof random !== "function") throw new TypeError("Random source must be a function");
    const generators = {
      easy: generateEasyPuzzle,
      medium: generateMediumPuzzle,
      hard: generateHardPuzzle,
      harder: generateHarderPuzzle,
      hardest: generateHardestPuzzle
    };
    return generators[difficulty](random);
  }

  function isSolvedCorrectly(board, solution) {
    return isValidBoard(board)
      && Array.isArray(solution)
      && board.every((row, rowIndex) => row.every((value, columnIndex) => value === solution[rowIndex][columnIndex]));
  }

  function createDraftGrid() {
    return Array.from({ length: SIZE }, () =>
      Array.from({ length: SIZE }, () => new Set()));
  }

  function toggleDraft(cellDrafts, digit) {
    if (!(cellDrafts instanceof Set)) throw new TypeError("Cell drafts must be a Set");
    if (!DIGITS.includes(digit)) throw new RangeError("Draft number must be between 1 and 9");
    if (cellDrafts.delete(digit)) return false;
    cellDrafts.add(digit);
    return true;
  }

  function start() {
    const setupScreen = document.getElementById("setupScreen");
    const gameScreen = document.getElementById("gameScreen");
    const setupForm = document.getElementById("setupForm");
    const languageElement = document.getElementById("language");
    const gameModeElement = document.getElementById("gameMode");
    const boardElement = document.getElementById("sudokuBoard");
    const difficultyElement = document.getElementById("difficulty");
    const generateButton = document.getElementById("generateButton");
    const settingsButton = document.getElementById("settingsButton");
    const modeBadge = document.getElementById("modeBadge");
    const modeDescription = document.getElementById("modeDescription");
    const settingsNotice = document.getElementById("settingsNotice");
    const numberPad = document.getElementById("numberPad");
    const draftModeButton = document.getElementById("draftModeButton");
    const eraseButton = document.getElementById("eraseButton");
    const statusElement = document.getElementById("status");
    const puzzleTitle = document.getElementById("puzzleTitle");
    let puzzle = null;
    let solution = null;
    let playerBoard = null;
    let drafts = createDraftGrid();
    let selectedCell = null;
    let activeMode = "traditional";
    let activeDifficulty = "easy";
    let draftMode = false;
    let activeLanguage = "ca";
    let settingsWarning = "";
    let languageWarning = false;
    let lastStatus = { key: "generateBegin", values: {}, kind: "" };

    function translate(key, values = {}) {
      const message = TRANSLATIONS[activeLanguage][key];
      if (typeof message !== "string") throw new Error(`Missing ${activeLanguage} Sudoku translation: ${key}`);
      return message.replace(/\{(\w+)\}/g, (match, name) =>
        Object.hasOwn(values, name) ? String(values[name]) : match);
    }

    function difficultyName(difficulty) {
      return translate(`difficulty${difficulty[0].toUpperCase()}${difficulty.slice(1)}`);
    }

    function modeName(mode) {
      return translate(mode === "fast" ? "modeFast" : "modeTraditional");
    }

    function applyLanguage() {
      activeLanguage = languageElement.value;
      document.documentElement.lang = activeLanguage;
      document.title = translate("pageTitle");
      document.getElementById("setupHomeLink").setAttribute("aria-label", translate("backToGames"));
      document.getElementById("gameHomeLink").setAttribute("aria-label", translate("backToGames"));
      document.getElementById("boardPanel").setAttribute("aria-label", translate("boardLabel"));
      document.getElementById("setupHomeLabel").textContent = translate("gamesLabel");
      document.getElementById("gameHomeLabel").textContent = translate("gamesLabel");
      document.getElementById("setupEyebrow").textContent = translate("eyebrow");
      document.getElementById("setupEyebrowText").textContent = translate("chooseGame");
      document.getElementById("setupHeading").textContent = translate("setupHeading");
      document.getElementById("setupIntroText").textContent = translate("setupIntro");
      document.getElementById("languageLabel").textContent = translate("languageLabel");
      languageElement.setAttribute("aria-label", translate("languageAria"));
      document.getElementById("gameStyleLabel").textContent = translate("gameStyleLabel");
      gameModeElement.setAttribute("aria-label", translate("gameStyleAria"));
      gameModeElement.querySelector('[value="traditional"]').textContent = translate("modeTraditional");
      gameModeElement.querySelector('[value="fast"]').textContent = translate("modeFast");
      document.getElementById("difficultyLabel").textContent = translate("difficultyLabel");
      difficultyElement.setAttribute("aria-label", translate("difficultyAria"));
      for (const option of difficultyElement.options) option.textContent = difficultyName(option.value);
      document.getElementById("setupGenerateButton").textContent = translate("generate");
      settingsButton.textContent = translate("settings");
      generateButton.textContent = translate("newPuzzle");
      document.getElementById("sudokuBoard").setAttribute("aria-label", translate("boardLabel"));
      document.getElementById("playPanel").setAttribute("aria-label", translate("controlsLabel"));
      numberPad.setAttribute("aria-label", translate("chooseNumber"));
      numberPad.querySelectorAll("[data-number]").forEach(button => {
        button.setAttribute("aria-label", translate("enterNumber", { number: button.dataset.number }));
      });
      document.getElementById("instructionsText").textContent = translate("instructions");
      document.getElementById("keyboardHint").textContent = translate("keyboardHint");
      document.getElementById("draftModeButton").setAttribute("aria-label", translate("draftToggleAria"));
      modeDescription.textContent = translate(gameModeElement.value === "fast" ? "fastDescription" : "traditionalDescription");
      updateDraftControls();
      settingsNotice.textContent = settingsWarning ? translate(settingsWarning) : "";
      settingsNotice.hidden = !settingsWarning;
      const languageNotice = document.getElementById("languageNotice");
      languageNotice.textContent = translate("choicesNotRemembered");
      languageNotice.hidden = !languageWarning;
      if (playerBoard) {
        const label = `${modeName(activeMode)} · ${difficultyName(activeDifficulty)}`;
        modeBadge.textContent = label.toUpperCase();
        puzzleTitle.textContent = isSolvedCorrectly(playerBoard, solution) ? translate("puzzleComplete") : label;
        updateBoard();
      } else {
        puzzleTitle.textContent = translate("instructionsTitle");
      }
      const values = { ...lastStatus.values };
      if (lastStatus.key === "statusReady") values.difficulty = difficultyName(activeDifficulty);
      setStatus(lastStatus.key, values, lastStatus.kind);
    }

    function setStatus(key, values = {}, kind = "") {
      lastStatus = { key, values, kind };
      statusElement.textContent = translate(key, values);
      statusElement.dataset.kind = kind;
    }

    function updateModeDescription() {
      modeDescription.textContent = translate(gameModeElement.value === "fast" ? "fastDescription" : "traditionalDescription");
    }

    function saveFormPreferences() {
      settingsWarning = writePreferences(gameModeElement.value, difficultyElement.value, languageElement.value);
      settingsNotice.textContent = settingsWarning ? translate(settingsWarning) : "";
      settingsNotice.hidden = !settingsWarning;
    }

    function updateDraftControls() {
      draftModeButton.textContent = translate(draftMode ? "draftOn" : "draftOff");
      draftModeButton.setAttribute("aria-pressed", String(draftMode));
      eraseButton.textContent = translate(draftMode ? "clearDrafts" : "eraseSelected");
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
        cell.replaceChildren();
        if (value !== null) {
          const answer = document.createElement("span");
          answer.className = "answer-value";
          answer.textContent = String(value);
          cell.append(answer);
        } else if (drafts[row][column].size > 0) {
          const draftGrid = document.createElement("span");
          draftGrid.className = "draft-grid";
          draftGrid.setAttribute("aria-hidden", "true");
          for (const digit of DIGITS) {
            const draftNumber = document.createElement("span");
            draftNumber.className = drafts[row][column].has(digit) ? "draft-number visible" : "draft-number";
            if (drafts[row][column].has(digit)) draftNumber.textContent = String(digit);
            draftGrid.append(draftNumber);
          }
          cell.append(draftGrid);
        }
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
        const draftLabel = drafts[row][column].size
          ? translate("draftNotes", { numbers: [...drafts[row][column]].sort((first, second) => first - second).join(", ") })
          : "";
        cell.setAttribute("aria-label", translate("cellLabel", {
          row: row + 1,
          column: column + 1,
          given: isGiven ? translate("given") : "",
          value: value === null ? translate("empty") : value,
          draft: draftLabel
        }));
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
        puzzleTitle.textContent = translate("puzzleComplete");
        setStatus("solved", {}, "success");
      } else {
        setStatus(activeMode === "fast" ? "notSolvedFast" : "notSolved", {}, "error");
      }
      return true;
    }

    function enterDigit(digit) {
      if (!playerBoard || !selectedCell) {
        setStatus("selectEmpty", {}, "warning");
        return;
      }
      const { row, column } = selectedCell;
      if (puzzle[row][column] !== null) {
        setStatus("clueNumber", {}, "warning");
        return;
      }
      if (draftMode) {
        if (playerBoard[row][column] !== null) {
          setStatus("eraseAnswerForDraft", {}, "warning");
          return;
        }
        const added = toggleDraft(drafts[row][column], digit);
        updateBoard();
        setStatus(added ? "draftAdded" : "draftRemoved", { number: digit });
        return;
      }
      playerBoard[row][column] = digit;
      drafts[row][column].clear();
      updateBoard();
      if (!checkCompletion()) setStatus("entered", { number: digit });
    }

    function eraseSelected() {
      if (!playerBoard || !selectedCell) {
        setStatus("selectEmpty", {}, "warning");
        return;
      }
      const { row, column } = selectedCell;
      if (puzzle[row][column] !== null) {
        setStatus("clueCannotErase", {}, "warning");
        return;
      }
      if (draftMode) {
        if (playerBoard[row][column] !== null) {
          setStatus("turnOffDraft", {}, "warning");
          return;
        }
        drafts[row][column].clear();
        updateBoard();
        setStatus("draftsCleared");
        return;
      }
      playerBoard[row][column] = null;
      drafts[row][column].clear();
      updateBoard();
      setStatus("squareCleared");
    }

    function generate() {
      const difficulty = difficultyElement.value;
      activeMode = gameModeElement.value;
      activeDifficulty = difficulty;
      saveFormPreferences();
      const generated = generatePuzzle(difficulty);
      puzzle = generated.puzzle.map(row => [...row]);
      solution = generated.solution;
      playerBoard = puzzle.map(row => [...row]);
      drafts = createDraftGrid();
      selectedCell = null;
      draftMode = false;
      const modeLabel = modeName(activeMode);
      const difficultyLabel = difficultyName(difficulty);
      modeBadge.textContent = `${modeLabel.toUpperCase()} · ${difficultyLabel.toUpperCase()}`;
      puzzleTitle.textContent = `${modeLabel} · ${difficultyLabel}`;
      numberPad.querySelectorAll("[data-number]").forEach(button => { button.disabled = false; });
      draftModeButton.disabled = false;
      eraseButton.disabled = false;
      updateDraftControls();
      setupScreen.hidden = true;
      gameScreen.hidden = false;
      renderBoard();
      setStatus("statusReady", { difficulty: difficultyLabel, clues: generated.clues });
    }

    boardElement.addEventListener("click", event => {
      const cell = event.target.closest("[data-row]");
      if (!cell || !playerBoard) return;
      selectCell(Number(cell.dataset.row), Number(cell.dataset.column));
      const { row, column } = selectedCell;
      setStatus(puzzle[row][column] === null ? "selectedCell" : "selectedClue", {
        row: row + 1,
        column: column + 1
      });
    });

    numberPad.addEventListener("click", event => {
      const button = event.target.closest("[data-number]");
      if (button) enterDigit(Number(button.dataset.number));
    });
    draftModeButton.addEventListener("click", () => {
      draftMode = !draftMode;
      updateDraftControls();
      setStatus(draftMode ? "draftModeOn" : "draftModeOff");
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
    languageElement.addEventListener("change", () => {
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, languageElement.value);
        languageWarning = false;
      } catch (error) {
        if (!isStorageError(error)) throw error;
        languageWarning = true;
      }
      applyLanguage();
      saveFormPreferences();
    });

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
    try {
      const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      languageElement.value = Object.hasOwn(LANGUAGES, savedLanguage) ? savedLanguage : savedPreferences.language;
    } catch (error) {
      if (!isStorageError(error)) throw error;
      languageWarning = true;
      languageElement.value = savedPreferences.language;
    }
    settingsWarning = savedPreferences.warning;
    applyLanguage();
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
    generateHarderPuzzle,
    generateHardestPuzzle,
    generatePuzzle,
    isSolvedCorrectly,
    toggleDraft,
    start
  };
}));
