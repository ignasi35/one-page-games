(function (root, factory) {
  const game = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = game;
  } else {
    root.TileTransform = game;
  }
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULT_SIZE = 6;
  const COLORS = {
    red: "#ed6a62",
    yellow: "#f2c94c",
    blue: "#6289df",
    orange: "#eb934b",
    green: "#55ad68",
    purple: "#9b72ce",
    brown: "#8b604a"
  };
  const COLOR_COMPONENTS = { red: 1, yellow: 2, blue: 4, orange: 3, green: 6, purple: 5, brown: 7 };
  const COMPONENT_COLORS = { 1: "red", 2: "yellow", 3: "orange", 4: "blue", 5: "purple", 6: "green", 7: "brown" };
  const SHAPES = {
    I: [[0, 0], [1, 0], [2, 0], [3, 0]],
    O: [[0, 0], [0, 1], [1, 0], [1, 1]],
    T: [[0, 0], [0, 1], [0, 2], [1, 1]],
    L: [[0, 0], [1, 0], [2, 0], [2, 1]],
    S: [[0, 1], [0, 2], [1, 0], [1, 1]],
    J: [[0, 1], [1, 1], [2, 0], [2, 1]],
    Z: [[0, 0], [0, 1], [1, 1], [1, 2]]
  };
  const SHAPE_NAMES = Object.keys(SHAPES);
  const COLOR_NAMES = Object.keys(COLORS);
  const LEVEL_COUNT = 200;
  const PER_TILE_LEVEL = 70;
  const OVERLAP_LEVEL = 90;
  const PROGRESS_STORAGE_KEY = "tile-transform-progress-v1";
  const LANGUAGE_STORAGE_KEY = "one-page-games-language";
  const TEXT = {
    ca: {
      title: "Transforma les fitxes", language: "Idioma", languageAria: "Tria l'idioma de la interfície",
      languageWarning: "No es pot desar l'idioma en aquest dispositiu.", games: "Jocs", back: "Torna als jocs",
      eyebrow: "REPTE DE PATRONS", level: "Nivell", chooseLevel: "Tria el nivell", instructions: "Instruccions del repte",
      levelCount: (level, total) => `Nivell ${level} de ${total}`,
      lesson: "Observa l'exemple. Descobreix què ha canviat i fes el mateix al repte.",
      perTile: "Cada fitxa de color pot canviar de manera diferent. Copia els canvis al repte.",
      overlap: "Les fitxes canvien per separat; si se superposen, barregen colors (vermell + blau = lila, blau + groc = verd, vermell + groc = taronja).",
      example: "Exemple", look: "Observa bé", puzzle: "El teu repte", same: "Fes el mateix canvi",
      before: "Abans", after: "Després", answer: "La teva resposta", exampleBefore: "Exemple abans", exampleAfter: "Exemple després", puzzleBefore: "Repte abans",
      board: (name, rows, columns) => `${name}, ${rows} per ${columns}`,
      cell: (row, column, color) => `Fila ${row}, columna ${column}, ${color ? `fitxa ${TEXT.ca.colors[color]}` : "buida"}`,
      colors: { red: "vermella", yellow: "groga", blue: "blava", orange: "taronja", green: "verda", purple: "lila", brown: "marró" },
      colorChoice: "Tria un color de fitxa", tileColor: "Color de fitxa",
      swatch: color => `Color de fitxa ${TEXT.ca.colors[color]}`,
      previous: "Nivell anterior", next: "Nivell següent", clear: "Esborra", check: "Comprova",
      complete: "Nivell completat.", fill: "Omple la resposta i comprova-la per desbloquejar el següent.",
      keepGoing: "Continua o comprova la resposta.", cleared: "Esborrat. Torna a provar el repte.",
      solvedAll: "🎉 Has resolt els 200 nivells!", correct: "✅ Correcte! Següent en 2 s o prem Següent.",
      incorrect: "❌ Encara no. Revisa les posicions i els colors.",
      "Saved progress could not be read.": "No s'ha pogut llegir el progrés desat.",
      "Saved progress was invalid.": "El progrés desat no és vàlid.",
      "Progress storage unavailable.": "El progrés desat no està disponible.",
      "Progress not saved.": "No s'ha desat el progrés."
    },
    en: {
      title: "Tile Transform", language: "Language", languageAria: "Choose interface language",
      languageWarning: "Language cannot be saved on this device.", games: "Games", back: "Back to all games",
      eyebrow: "PATTERN PUZZLE", level: "Level", chooseLevel: "Choose level", instructions: "Puzzle instructions",
      levelCount: (level, total) => `Level ${level} of ${total}`,
      lesson: "Study the example. Work out what changed, then do the same to the puzzle.",
      perTile: "Each colored tile can change in a different way. Copy those changes onto the puzzle.",
      overlap: "Tiles change separately; overlaps mix colors (red + blue = purple, blue + yellow = green, red + yellow = orange).",
      example: "Example", look: "Look closely", puzzle: "Your puzzle", same: "Use the same change",
      before: "Before", after: "After", answer: "Your answer", exampleBefore: "Example before", exampleAfter: "Example after", puzzleBefore: "Puzzle before",
      board: (name, rows, columns) => `${name}, ${rows} by ${columns}`,
      cell: (row, column, color) => `Row ${row}, column ${column}, ${color ? `${color} tile` : "empty"}`,
      colors: {}, colorChoice: "Choose a tile color", tileColor: "Tile color", swatch: color => `${color} tile color`,
      previous: "Previous level", next: "Next level", clear: "Clear", check: "Check",
      complete: "Level complete.", fill: "Fill the answer; check to unlock Next.",
      keepGoing: "Keep going, or check your answer.", cleared: "Cleared. Try the puzzle again.",
      solvedAll: "🎉 You solved all 200 levels!", correct: "✅ Correct! Next in 2s or tap Next.",
      incorrect: "❌ Not quite. Check positions and colors.",
      "Saved progress could not be read.": "Saved progress could not be read.",
      "Saved progress was invalid.": "Saved progress was invalid.",
      "Progress storage unavailable.": "Progress storage unavailable.",
      "Progress not saved.": "Progress not saved."
    }
  };
  const SIZE_BANDS = [
    [[2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [5, 7], [7, 5]],
    [[3, 4], [4, 4], [4, 5], [5, 5], [5, 7], [6, 6], [7, 7], [7, 5]],
    [[4, 5], [5, 5], [5, 7], [6, 6], [7, 7], [7, 5], [6, 7], [7, 6]],
    [[5, 5], [5, 7], [6, 6], [7, 7], [6, 7], [7, 6], [7, 5], [5, 6]],
    [[6, 6], [7, 7], [6, 7], [7, 6], [5, 7], [7, 5], [6, 5], [5, 6]]
  ];
  const COLOR_MAPS = [
    { red: "blue" },
    { green: "purple" },
    { yellow: "red" },
    { blue: "yellow" },
    { purple: "green" },
    { red: "orange", yellow: "green" },
    { blue: "red", green: "yellow" }
  ];
  const RULE_TEMPLATES = [
    { type: "shift", dx: 1, dy: 0 },
    { type: "mirrorH" },
    { type: "shift", dx: 0, dy: 1 },
    { type: "mirrorV" },
    { type: "gravity" },
    { type: "shift", dx: -1, dy: 0 },
    { type: "shift", dx: 0, dy: -1 },
    { type: "recolor" }
  ];

  function parseProgress(serialized) {
    const emptyProgress = { lastVisitedLevel: 1, completedLevels: [], warning: "" };
    if (serialized === null) return emptyProgress;

    let progress;
    try {
      progress = JSON.parse(serialized);
    } catch (error) {
      if (error instanceof SyntaxError) {
        return { ...emptyProgress, warning: "Saved progress could not be read." };
      }
      throw error;
    }

    const validLevel = level => Number.isInteger(level) && level >= 1 && level <= LEVEL_COUNT;
    if (!progress || !validLevel(progress.lastVisitedLevel)
      || !Array.isArray(progress.completedLevels) || !progress.completedLevels.every(validLevel)) {
      return { ...emptyProgress, warning: "Saved progress was invalid." };
    }
    return {
      lastVisitedLevel: progress.lastVisitedLevel,
      completedLevels: [...new Set(progress.completedLevels)],
      warning: ""
    };
  }

  function getAvailableLevels(completedLevels) {
    if (!Array.isArray(completedLevels)
      || completedLevels.some(level => !Number.isInteger(level) || level < 1 || level > LEVEL_COUNT)) {
      throw new Error("Completed levels must be valid level numbers");
    }

    const completed = new Set(completedLevels);
    const available = new Set(completed);
    let nextPlayable = 1;
    while (completed.has(nextPlayable) && nextPlayable <= LEVEL_COUNT) nextPlayable += 1;
    if (nextPlayable <= LEVEL_COUNT) available.add(nextPlayable);
    return [...available].sort((first, second) => first - second);
  }

  function isStorageError(error) {
    return error && (error.name === "SecurityError" || error.name === "QuotaExceededError");
  }

  function readProgress() {
    try {
      return parseProgress(window.localStorage.getItem(PROGRESS_STORAGE_KEY));
    } catch (error) {
      if (isStorageError(error)) {
        return {
          lastVisitedLevel: 1,
          completedLevels: [],
          warning: "Progress storage unavailable."
        };
      }
      throw error;
    }
  }

  function emptyGrid(rows = DEFAULT_SIZE, columns = rows) {
    return Array.from({ length: rows }, () => Array(columns).fill(null));
  }

  function buildGrid(pieces, rows = DEFAULT_SIZE, columns = rows) {
    const grid = emptyGrid(rows, columns);
    for (const [color, shape, top, left] of pieces) {
      if (!COLORS[color]) throw new Error(`Unknown tile color: ${color}`);
      if (!SHAPES[shape]) throw new Error(`Unknown tile shape: ${shape}`);
      for (const [rowOffset, columnOffset] of SHAPES[shape]) {
        const row = top + rowOffset;
        const column = left + columnOffset;
        if (row < 0 || column < 0 || row >= rows || column >= columns) {
          throw new Error(`Shape ${shape} extends outside the ${rows} by ${columns} grid`);
        }
        if (grid[row][column]) throw new Error(`Shape ${shape} overlaps another tile`);
        grid[row][column] = color;
      }
    }
    return grid;
  }

  function applySingleRule(grid, rule) {
    const rows = grid.length;
    const columns = grid[0].length;
    if (rule.type === "mirrorH") return grid.map(row => row.slice().reverse());
    if (rule.type === "mirrorV") return grid.slice().reverse().map(row => row.slice());
    if (rule.type === "recolor") {
      for (const [source, target] of Object.entries(rule.map)) {
        if (!COLORS[source] || !COLORS[target]) throw new Error(`Unknown tile color mapping: ${source} to ${target}`);
      }
      return grid.map(row => row.map(color => color && rule.map[color] ? rule.map[color] : color));
    }
    if (rule.type === "shift" || rule.type === "gravity") {
      const result = emptyGrid(rows, columns);
      if (rule.type === "shift") {
        grid.forEach((row, rowIndex) => row.forEach((color, columnIndex) => {
          if (!color) return;
          const nextRow = rowIndex + rule.dy;
          const nextColumn = columnIndex + rule.dx;
          if (nextRow >= 0 && nextRow < rows && nextColumn >= 0 && nextColumn < columns) {
            result[nextRow][nextColumn] = color;
          }
        }));
        return result;
      }
      for (let column = 0; column < columns; column += 1) {
        const tiles = grid.map(row => row[column]).filter(Boolean);
        const firstRow = rows - tiles.length;
        tiles.forEach((color, index) => {
          result[firstRow + index][column] = color;
        });
      }
      return result;
    }
    throw new Error(`Unknown transformation: ${rule.type}`);
  }

  function applyRule(grid, rule) {
    const transformations = Array.isArray(rule) ? rule : [rule];
    return transformations.reduce((result, transformation) => applySingleRule(result, transformation), grid);
  }

  function mixColors(first, second) {
    if (!COLOR_COMPONENTS[first]) throw new Error(`Unknown tile color: ${first}`);
    if (!COLOR_COMPONENTS[second]) throw new Error(`Unknown tile color: ${second}`);
    const components = COLOR_COMPONENTS[first] | COLOR_COMPONENTS[second];
    return COMPONENT_COLORS[components];
  }

  function tileColor(number, pieceIndex) {
    if (number === OVERLAP_LEVEL) return ["red", "blue", "yellow"][pieceIndex];
    return COLOR_NAMES[(number * 2 + pieceIndex * 2) % COLOR_NAMES.length];
  }

  function getTileRules(number, count) {
    if (number === OVERLAP_LEVEL) {
      return [
        { type: "shift", dx: 1, dy: 0 },
        { type: "shift", dx: -1, dy: 0 },
        { type: "mirrorH" }
      ].slice(0, count);
    }
    const start = (number * 3 + 1) % RULE_TEMPLATES.length;
    return Array.from({ length: count }, (_, pieceIndex) => {
      const template = RULE_TEMPLATES[(start + pieceIndex) % RULE_TEMPLATES.length];
      if (template.type !== "recolor") return { ...template };
      const source = tileColor(number, pieceIndex);
      const sourceIndex = COLOR_NAMES.indexOf(source);
      const target = COLOR_NAMES[(sourceIndex + 1 + ((number + pieceIndex) % (COLOR_NAMES.length - 1))) % COLOR_NAMES.length];
      return { type: "recolor", map: { [source]: target } };
    });
  }

  function transformTile(piece, rule, rows, columns) {
    if (!COLORS[piece.color]) throw new Error(`Unknown tile color: ${piece.color}`);
    if (!SHAPES[piece.shape]) throw new Error(`Unknown tile shape: ${piece.shape}`);
    const cells = SHAPES[piece.shape].map(([row, column]) => [piece.top + row, piece.left + column]);
    let color = piece.color;

    for (const transformation of Array.isArray(rule) ? rule : [rule]) {
      if (transformation.type === "mirrorH") {
        cells.forEach(cell => { cell[1] = columns - 1 - cell[1]; });
      } else if (transformation.type === "mirrorV") {
        cells.forEach(cell => { cell[0] = rows - 1 - cell[0]; });
      } else if (transformation.type === "shift") {
        cells.forEach(cell => {
          cell[0] += transformation.dy;
          cell[1] += transformation.dx;
        });
      } else if (transformation.type === "gravity") {
        const drop = rows - 1 - Math.max(...cells.map(cell => cell[0]));
        cells.forEach(cell => { cell[0] += drop; });
      } else if (transformation.type === "recolor") {
        for (const [source, target] of Object.entries(transformation.map)) {
          if (!COLORS[source] || !COLORS[target]) throw new Error(`Unknown tile color mapping: ${source} to ${target}`);
        }
        color = transformation.map[color] || color;
      } else {
        throw new Error(`Unknown transformation: ${transformation.type}`);
      }
    }

    return { color, cells };
  }

  function getTransformedTiles(pieces, tileRules, rows, columns) {
    if (pieces.length !== tileRules.length) throw new Error("Every tile must have its own transformation");
    return pieces.map((piece, index) => transformTile(piece, tileRules[index], rows, columns));
  }

  function tileOutputFits(pieces, tileRules, rows, columns, allowOverlap) {
    const occupied = new Set();
    for (const tile of getTransformedTiles(pieces, tileRules, rows, columns)) {
      for (const [row, column] of tile.cells) {
        if (row < 0 || column < 0 || row >= rows || column >= columns) return false;
        const position = `${row}:${column}`;
        if (!allowOverlap && occupied.has(position)) return false;
        occupied.add(position);
      }
    }
    return true;
  }

  function applyTileRules(pieces, tileRules, rows, columns, allowOverlap = false) {
    const result = emptyGrid(rows, columns);
    for (const tile of getTransformedTiles(pieces, tileRules, rows, columns)) {
      for (const [row, column] of tile.cells) {
        if (row < 0 || column < 0 || row >= rows || column >= columns) {
          throw new Error("Tile transformation extends outside the matrix");
        }
        if (result[row][column]) {
          if (!allowOverlap) throw new Error("Tile transformations overlap");
          result[row][column] = mixColors(result[row][column], tile.color);
        } else {
          result[row][column] = tile.color;
        }
      }
    }
    return result;
  }

  function sameGrid(first, second) {
    return first.length === second.length
      && first.every((row, rowIndex) => row.length === second[rowIndex].length
        && row.every((cell, columnIndex) => cell === second[rowIndex][columnIndex]));
  }

  function describeSingleRule(rule) {
    if (rule.type === "mirrorH") return "Mirror left to right";
    if (rule.type === "mirrorV") return "Mirror top to bottom";
    if (rule.type === "gravity") return "Let every tile fall to the bottom";
    if (rule.type === "recolor") {
      return `Change ${Object.entries(rule.map).map(([source, target]) => `${source} to ${target}`).join(" and ")}`;
    }
    if (rule.type === "shift") {
      if (rule.dx > 0) return `Move every tile ${rule.dx} square${rule.dx === 1 ? "" : "s"} right`;
      if (rule.dx < 0) return `Move every tile ${Math.abs(rule.dx)} square${rule.dx === -1 ? "" : "s"} left`;
      if (rule.dy > 0) return `Move every tile ${rule.dy} square${rule.dy === 1 ? "" : "s"} down`;
      return `Move every tile ${Math.abs(rule.dy)} square${rule.dy === -1 ? "" : "s"} up`;
    }
    throw new Error(`Unknown transformation: ${rule.type}`);
  }

  function describeRule(rule) {
    return (Array.isArray(rule) ? rule : [rule]).map(describeSingleRule).join(", then ");
  }

  function sameSize(first, second) {
    return first && second && first[0] === second[0] && first[1] === second[1];
  }

  function chooseSizePair(number, tier, previousExampleSize, previousPuzzleSize) {
    const options = tier === 0 && number > 10 ? SIZE_BANDS[tier].slice(1) : SIZE_BANDS[tier];
    const exampleStart = (number * 3 + tier) % options.length;
    const puzzleStart = (number * 5 + tier + 1) % options.length;
    let exampleSize;
    let puzzleSize;

    for (let exampleOffset = 0; exampleOffset < options.length && !exampleSize; exampleOffset += 1) {
      const candidateExample = options[(exampleStart + exampleOffset) % options.length];
      if (sameSize(candidateExample, previousExampleSize)) continue;
      for (let puzzleOffset = 0; puzzleOffset < options.length; puzzleOffset += 1) {
        const candidatePuzzle = options[(puzzleStart + puzzleOffset) % options.length];
        if (sameSize(candidatePuzzle, candidateExample) || sameSize(candidatePuzzle, previousPuzzleSize)) continue;
        exampleSize = candidateExample;
        puzzleSize = candidatePuzzle;
        break;
      }
    }

    if (!exampleSize || !puzzleSize) throw new Error(`Could not choose distinct matrix sizes for level ${number}`);
    return { exampleSize, puzzleSize };
  }

  function getRuleSequence(number, tier, exampleSize, puzzleSize) {
    if ([exampleSize, puzzleSize].some(([rows, columns]) => rows === 2 && columns === 2)) {
      return [{ type: "recolor", map: COLOR_MAPS[(number - 1) % 5] }];
    }

    const requestedCount = number <= 10
      ? 1
      : number <= 30
        ? (number % 4 === 0 ? 2 : 1)
        : number % 5 === 0
          ? 3
          : number % 2 === 0 ? 2 : 1;
    const sequence = [];
    const signatures = new Set();
    const start = (number * 5 + tier) % RULE_TEMPLATES.length;

    for (let offset = 0; sequence.length < requestedCount && offset < RULE_TEMPLATES.length * 2; offset += 1) {
      const template = RULE_TEMPLATES[(start + offset * 3) % RULE_TEMPLATES.length];
      let transformer = template;
      if (template.type === "recolor") {
        let map = COLOR_MAPS[(number + offset + tier) % COLOR_MAPS.length];
        if (tier === 0) map = COLOR_MAPS[(number + offset + tier) % 5];
        transformer = { type: "recolor", map };
      }
      const signature = transformer.type === "shift"
        ? `${transformer.type}:${transformer.dx}:${transformer.dy}`
        : transformer.type;
      if (signatures.has(signature)) continue;
      signatures.add(signature);
      sequence.push(transformer);
    }

    const gravityIndex = sequence.findIndex(transformer => transformer.type === "gravity");
    const shiftIndex = sequence.findIndex(transformer => transformer.type === "shift");
    if (gravityIndex !== -1 && shiftIndex !== -1 && gravityIndex < shiftIndex) {
      sequence.sort((first, second) => Number(second.type === "shift") - Number(first.type === "shift"));
    }

    return sequence;
  }

  function countsTiles(grid) {
    return grid.reduce((count, row) => count + row.filter(Boolean).length, 0);
  }

  function canPlaceShape(grid, shape, top, left) {
    const rows = grid.length;
    const columns = grid[0].length;
    return SHAPES[shape].every(([rowOffset, columnOffset]) => {
      const row = top + rowOffset;
      const column = left + columnOffset;
      return row >= 0 && column >= 0 && row < rows && column < columns && !grid[row][column];
    });
  }

  function generatePieces(rows, columns, number, side, count, rule) {
    const grid = emptyGrid(rows, columns);
    const pieces = [];
    const positions = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) positions.push([row, column]);
    }
    const mapSources = [];
    for (const transformer of rule) {
      if (transformer.type === "recolor") {
        for (const source of Object.keys(transformer.map)) {
          if (!mapSources.includes(source)) mapSources.push(source);
        }
      }
    }

    for (let pieceIndex = 0; pieceIndex < count; pieceIndex += 1) {
      const shapeStart = (number * 3 + side * 2 + pieceIndex * 5) % SHAPE_NAMES.length;
      const positionStart = (number * 13 + side * 7 + pieceIndex * 11) % positions.length;
      const color = mapSources[pieceIndex] || COLOR_NAMES[(number * 3 + side + pieceIndex * 2) % COLOR_NAMES.length];
      let placed = false;

      for (let shapeOffset = 0; shapeOffset < SHAPE_NAMES.length && !placed; shapeOffset += 1) {
        const shape = SHAPE_NAMES[(shapeStart + shapeOffset) % SHAPE_NAMES.length];
        for (let positionOffset = 0; positionOffset < positions.length; positionOffset += 1) {
          const [top, left] = positions[(positionStart + positionOffset) % positions.length];
          if (!canPlaceShape(grid, shape, top, left)) continue;

          const trial = grid.map(row => row.slice());
          for (const [rowOffset, columnOffset] of SHAPES[shape]) {
            trial[top + rowOffset][left + columnOffset] = color;
          }
          if (countsTiles(applyRule(trial, rule)) !== countsTiles(trial)) continue;

          for (const [rowOffset, columnOffset] of SHAPES[shape]) {
            grid[top + rowOffset][left + columnOffset] = color;
          }
          pieces.push([color, shape, top, left]);
          placed = true;
          break;
        }
      }
      if (!placed) return null;
    }
    return pieces;
  }

  function generateTilePieces(rows, columns, number, side, tileRules, allowOverlap) {
    const count = tileRules.length;
    const grid = emptyGrid(rows, columns);
    const pieces = [];
    const positions = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) positions.push([row, column]);
    }

    for (let pieceIndex = 0; pieceIndex < count; pieceIndex += 1) {
      const shapeStart = (number * 3 + side * 2 + pieceIndex * 5) % SHAPE_NAMES.length;
      const positionStart = (number * 13 + side * 7 + pieceIndex * 11) % positions.length;
      const color = tileColor(number, pieceIndex);
      let placed = false;
      for (let shapeOffset = 0; shapeOffset < SHAPE_NAMES.length && !placed; shapeOffset += 1) {
        const shape = SHAPE_NAMES[(shapeStart + shapeOffset) % SHAPE_NAMES.length];
        for (let positionOffset = 0; positionOffset < positions.length; positionOffset += 1) {
          const [top, left] = positions[(positionStart + positionOffset) % positions.length];
          if (!canPlaceShape(grid, shape, top, left)) continue;
          const candidate = { color, shape, top, left };
          const nextPieces = pieces.concat(candidate);
          if (!tileOutputFits(nextPieces, tileRules.slice(0, nextPieces.length), rows, columns, allowOverlap)) continue;
          for (const [rowOffset, columnOffset] of SHAPES[shape]) {
            grid[top + rowOffset][left + columnOffset] = color;
          }
          pieces.push(candidate);
          placed = true;
          break;
        }
      }
      if (!placed) return null;
    }
    return pieces;
  }

  function createLevels() {
    const levels = [];
    let previousExampleSize;
    let previousPuzzleSize;

    for (let number = 1; number <= LEVEL_COUNT; number += 1) {
      const tier = Math.min(4, Math.floor((number - 1) / 40));
      const pieceCount = tier + 1;
      const mode = number >= PER_TILE_LEVEL ? "perTile" : "wholeMatrix";
      const allowOverlap = number >= OVERLAP_LEVEL;
      const preferred = chooseSizePair(number, tier, previousExampleSize, previousPuzzleSize);
      const options = tier === 0 && number > 10 ? SIZE_BANDS[tier].slice(1) : SIZE_BANDS[tier];
      const exampleStart = options.findIndex(size => sameSize(size, preferred.exampleSize));
      const puzzleStart = options.findIndex(size => sameSize(size, preferred.puzzleSize));
      let selected;

      for (let exampleOffset = 0; exampleOffset < options.length && !selected; exampleOffset += 1) {
        const exampleSize = options[(exampleStart + exampleOffset) % options.length];
        if (sameSize(exampleSize, previousExampleSize)) continue;
        for (let puzzleOffset = 0; puzzleOffset < options.length; puzzleOffset += 1) {
          const puzzleSize = options[(puzzleStart + puzzleOffset) % options.length];
          if (sameSize(puzzleSize, exampleSize) || sameSize(puzzleSize, previousPuzzleSize)) continue;
          const rule = mode === "wholeMatrix" ? getRuleSequence(number, tier, exampleSize, puzzleSize) : [];
          const tileRules = mode === "perTile" ? getTileRules(number, pieceCount) : [];
          const sourcePieces = mode === "wholeMatrix"
            ? generatePieces(exampleSize[0], exampleSize[1], number, 0, pieceCount, rule)
            : generateTilePieces(exampleSize[0], exampleSize[1], number, 0, tileRules, allowOverlap);
          const puzzlePieces = mode === "wholeMatrix"
            ? generatePieces(puzzleSize[0], puzzleSize[1], number, 1, pieceCount, rule)
            : generateTilePieces(puzzleSize[0], puzzleSize[1], number, 1, tileRules, allowOverlap);
          if (sourcePieces && puzzlePieces) {
            selected = { exampleSize, puzzleSize, rule, tileRules, sourcePieces, puzzlePieces };
            break;
          }
        }
      }

      if (!selected) throw new Error(`Could not place all tiles for level ${number}`);
      const { exampleSize, puzzleSize, rule, tileRules, sourcePieces, puzzlePieces } = selected;
      const source = mode === "wholeMatrix"
        ? buildGrid(sourcePieces, exampleSize[0], exampleSize[1])
        : buildGrid(sourcePieces.map(piece => [piece.color, piece.shape, piece.top, piece.left]), exampleSize[0], exampleSize[1]);
      const puzzle = mode === "wholeMatrix"
        ? buildGrid(puzzlePieces, puzzleSize[0], puzzleSize[1])
        : buildGrid(puzzlePieces.map(piece => [piece.color, piece.shape, piece.top, piece.left]), puzzleSize[0], puzzleSize[1]);
      levels.push({
        number,
        mode,
        allowOverlap,
        rule,
        tileRules,
        source,
        sourcePieces,
        example: mode === "wholeMatrix"
          ? applyRule(source, rule)
          : applyTileRules(sourcePieces, tileRules, exampleSize[0], exampleSize[1], allowOverlap),
        puzzle,
        puzzlePieces,
        answer: mode === "wholeMatrix"
          ? applyRule(puzzle, rule)
          : applyTileRules(puzzlePieces, tileRules, puzzleSize[0], puzzleSize[1], allowOverlap),
        exampleRows: exampleSize[0],
        exampleColumns: exampleSize[1],
        puzzleRows: puzzleSize[0],
        puzzleColumns: puzzleSize[1]
      });
      previousExampleSize = exampleSize;
      previousPuzzleSize = puzzleSize;
    }

    return levels;
  }

  const LEVELS = createLevels();

  function isCorrect(answer, expected) {
    return sameGrid(answer, expected);
  }

  function paintBoard(element, grid, interactive, heading, text, boardName, boardLabel) {
    const rows = grid.length;
    const columns = grid[0].length;
    element.replaceChildren();
    element.dataset.rows = String(rows);
    element.dataset.columns = String(columns);
    element.style.setProperty("--row-count", rows);
    element.style.setProperty("--column-count", columns);
    element.setAttribute("role", "grid");
    element.setAttribute("aria-label", text.board(boardName, rows, columns));
    heading.textContent = `${boardLabel} (${rows} x ${columns})`;
    grid.forEach((row, rowIndex) => row.forEach((color, columnIndex) => {
      const cell = document.createElement(interactive ? "button" : "div");
      if (interactive) {
        cell.type = "button";
        cell.className = `cell${color ? " filled" : ""}`;
        cell.dataset.row = String(rowIndex);
        cell.dataset.column = String(columnIndex);
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", text.cell(rowIndex + 1, columnIndex + 1, color));
        cell.setAttribute("aria-pressed", String(Boolean(color)));
      } else {
        cell.className = `cell${color ? " filled" : ""}`;
        cell.setAttribute("role", "gridcell");
        cell.setAttribute("aria-label", text.cell(rowIndex + 1, columnIndex + 1, color));
      }
      if (color) cell.style.setProperty("--tile-color", COLORS[color]);
      element.append(cell);
    }));
  }

  function fitMatrix(space) {
    const matrix = space.querySelector(".matrix");
    if (!matrix || !space.clientWidth || !space.clientHeight) return;
    const styles = getComputedStyle(matrix);
    const rows = Number(matrix.dataset.rows);
    const columns = Number(matrix.dataset.columns);
    const horizontalExtras = parseFloat(styles.paddingLeft) + parseFloat(styles.paddingRight)
      + parseFloat(styles.borderLeftWidth) + parseFloat(styles.borderRightWidth)
      + parseFloat(styles.columnGap) * (columns - 1);
    const verticalExtras = parseFloat(styles.paddingTop) + parseFloat(styles.paddingBottom)
      + parseFloat(styles.borderTopWidth) + parseFloat(styles.borderBottomWidth)
      + parseFloat(styles.rowGap) * (rows - 1);
    const maxCellSize = parseFloat(getComputedStyle(space).getPropertyValue("--max-cell-size")) || 48;
    const cellSize = Math.min(
      (space.clientWidth - horizontalExtras) / columns,
      (space.clientHeight - verticalExtras) / rows,
      maxCellSize
    );
    if (cellSize <= 0) return;
    matrix.style.width = `${columns * cellSize + horizontalExtras}px`;
    matrix.style.height = `${rows * cellSize + verticalExtras}px`;
  }

  function start() {
    const levelSelect = document.getElementById("levelSelect");
    const answerElement = document.getElementById("answerGrid");
    const message = document.getElementById("message");
    const palette = document.getElementById("colorPicker");
    const languageElement = document.getElementById("language");
    const languageNotice = document.getElementById("languageNotice");
    let languageWarning = false;
    try {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      let legacy = null;
      if (saved === null) {
        try { legacy = JSON.parse(window.localStorage.getItem("sudoku-settings-v1")); }
        catch (error) { if (!(error instanceof SyntaxError)) throw error; }
      }
      languageElement.value = Object.hasOwn(TEXT, saved) ? saved : legacy && legacy.language === "en" ? "en" : "ca";
    } catch (error) {
      if (!isStorageError(error)) throw error;
      languageWarning = true;
    }
    let text = TEXT[languageElement.value];
    let lastMessage = { key: "fill", kind: "" };
    const savedProgress = readProgress();
    const completed = new Set(savedProgress.completedLevels.map(level => level - 1));
    const availableAtStart = getAvailableLevels(savedProgress.completedLevels);
    const nextPlayable = availableAtStart.find(level => !savedProgress.completedLevels.includes(level));
    let progressNotice = savedProgress.warning;
    let levelIndex = (availableAtStart.includes(savedProgress.lastVisitedLevel)
      ? savedProgress.lastVisitedLevel
      : nextPlayable || availableAtStart[availableAtStart.length - 1] || 1) - 1;
    const matrixSpaces = Array.from(document.querySelectorAll(".matrix-space"));
    let selectedColor = "red";
    let answerGrid = emptyGrid();
    let autoAdvanceTimer = null;

    Object.entries(COLORS).forEach(([color, hex]) => {
      const swatch = document.createElement("button");
      swatch.type = "button";
      swatch.className = "swatch";
      swatch.dataset.color = color;
      swatch.setAttribute("aria-label", text.swatch(color));
      swatch.setAttribute("aria-pressed", String(color === selectedColor));
      const swatchColor = document.createElement("span");
      swatchColor.className = "swatch-color";
      swatchColor.style.backgroundColor = hex;
      swatch.append(swatchColor);
      palette.append(swatch);
    });

    const resizeMatrices = () => matrixSpaces.forEach(fitMatrix);
    if (typeof ResizeObserver === "function") {
      const matrixObserver = new ResizeObserver(entries => entries.forEach(entry => fitMatrix(entry.target)));
      matrixSpaces.forEach(space => matrixObserver.observe(space));
    } else {
      window.addEventListener("resize", resizeMatrices);
    }

    function setMessage(key, kind = "") {
      lastMessage = { key, kind };
      message.textContent = text[key];
      message.dataset.kind = kind;
    }

    function paintBoards() {
      const level = LEVELS[levelIndex];
      paintBoard(document.getElementById("exampleBefore"), level.source, false, document.getElementById("exampleBeforeLabel"), text, text.exampleBefore, text.before);
      paintBoard(document.getElementById("exampleAfter"), level.example, false, document.getElementById("exampleAfterLabel"), text, text.exampleAfter, text.after);
      paintBoard(document.getElementById("puzzleBefore"), level.puzzle, false, document.getElementById("puzzleBeforeLabel"), text, text.puzzleBefore, text.before);
      paintBoard(answerElement, answerGrid, true, document.getElementById("answerLabel"), text, text.answer, text.answer);
      resizeMatrices();
    }

    function applyLanguage() {
      text = TEXT[languageElement.value];
      document.documentElement.lang = languageElement.value;
      document.title = text.title;
      document.getElementById("languageLabel").textContent = text.language;
      languageElement.setAttribute("aria-label", text.languageAria);
      languageNotice.textContent = text.languageWarning;
      languageNotice.hidden = !languageWarning;
      document.querySelector(".home-link").setAttribute("aria-label", text.back);
      document.querySelector(".home-link span").textContent = text.games;
      document.querySelector(".eyebrow").textContent = text.eyebrow;
      document.querySelector("h1").textContent = text.title;
      document.querySelector(".level-picker span").textContent = text.level;
      levelSelect.setAttribute("aria-label", text.chooseLevel);
      document.querySelector(".lesson-bar").setAttribute("aria-label", text.instructions);
      document.getElementById("exampleHeading").textContent = text.example;
      document.querySelector(".example-panel .panel-heading span").textContent = text.look;
      document.getElementById("puzzleHeading").textContent = text.puzzle;
      document.querySelector(".puzzle-panel .panel-heading span").textContent = text.same;
      document.querySelector(".palette").setAttribute("aria-label", text.colorChoice);
      document.querySelector(".toolbar-label").textContent = text.tileColor;
      palette.querySelectorAll(".swatch").forEach(swatch => swatch.setAttribute("aria-label", text.swatch(swatch.dataset.color)));
      document.getElementById("previousButton").setAttribute("aria-label", text.previous);
      document.getElementById("nextButton").setAttribute("aria-label", text.next);
      document.getElementById("resetButton").textContent = text.clear;
      document.getElementById("checkButton").textContent = text.check;
      const level = LEVELS[levelIndex];
      document.getElementById("levelCount").textContent = text.levelCount(level.number, LEVELS.length);
      document.getElementById("lessonText").textContent = level.number >= OVERLAP_LEVEL ? text.overlap
        : level.number >= PER_TILE_LEVEL ? text.perTile : text.lesson;
      paintBoards();
      setMessage(lastMessage.key, lastMessage.kind);
    }

    function clearAutoAdvance() {
      if (autoAdvanceTimer !== null) {
        window.clearTimeout(autoAdvanceTimer);
        autoAdvanceTimer = null;
      }
    }

    function updateLevelOptions() {
      const completedLevels = [...completed].map(index => index + 1);
      levelSelect.replaceChildren();
      getAvailableLevels(completedLevels).forEach(level => {
        const option = document.createElement("option");
        option.value = String(level - 1);
        option.textContent = String(level);
        levelSelect.append(option);
      });
      levelSelect.value = String(levelIndex);
    }

    function updateNavigation() {
      const completedLevels = [...completed].map(index => index + 1);
      const availableLevels = getAvailableLevels(completedLevels);
      document.getElementById("previousButton").disabled = !availableLevels.includes(levelIndex);
      document.getElementById("nextButton").disabled = !availableLevels.includes(levelIndex + 2);
    }

    function advanceToNextLevel() {
      clearAutoAdvance();
      const availableLevels = getAvailableLevels([...completed].map(index => index + 1));
      if (availableLevels.includes(levelIndex + 2)) {
        levelIndex += 1;
        renderLevel();
      }
    }

    function scheduleAutoAdvance() {
      clearAutoAdvance();
      autoAdvanceTimer = window.setTimeout(advanceToNextLevel, 2000);
    }

    function persistProgress() {
      const progress = {
        lastVisitedLevel: levelIndex + 1,
        completedLevels: [...completed].map(index => index + 1).sort((first, second) => first - second)
      };
      try {
        window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
      } catch (error) {
        if (!isStorageError(error)) throw error;
        progressNotice = "Progress not saved.";
        setMessage(progressNotice, "warning");
        return;
      }
      if (progressNotice) {
        setMessage(progressNotice, "warning");
        progressNotice = "";
      }
    }

    function updateAnswerCell(row, column) {
      const color = answerGrid[row][column];
      const cell = answerElement.querySelector(`[data-row="${row}"][data-column="${column}"]`);
      cell.classList.toggle("filled", Boolean(color));
      if (color) cell.style.setProperty("--tile-color", COLORS[color]);
      else cell.style.removeProperty("--tile-color");
      cell.setAttribute("aria-label", text.cell(row + 1, column + 1, color));
      cell.setAttribute("aria-pressed", String(Boolean(color)));
    }

    function renderLevel() {
      const level = LEVELS[levelIndex];
      answerGrid = emptyGrid(level.puzzleRows, level.puzzleColumns);
      updateLevelOptions();
      document.getElementById("progressBar").style.width = `${(level.number / LEVELS.length) * 100}%`;
      applyLanguage();
      updateNavigation();
      setMessage(completed.has(levelIndex)
        ? "complete"
        : "fill");
      persistProgress();
    }

    palette.addEventListener("click", event => {
      const swatch = event.target.closest("[data-color]");
      if (!swatch) return;
      selectedColor = swatch.dataset.color;
      palette.querySelectorAll(".swatch").forEach(button => {
        button.setAttribute("aria-pressed", String(button === swatch));
      });
    });

    answerElement.addEventListener("click", event => {
      const cell = event.target.closest("[data-row]");
      if (!cell) return;
      clearAutoAdvance();
      const row = Number(cell.dataset.row);
      const column = Number(cell.dataset.column);
      answerGrid[row][column] = answerGrid[row][column] === selectedColor ? null : selectedColor;
      updateAnswerCell(row, column);
      message.dataset.kind = "";
      setMessage("keepGoing");
    });

    levelSelect.addEventListener("change", () => {
      clearAutoAdvance();
      levelIndex = Number(levelSelect.value);
      renderLevel();
    });
    document.getElementById("previousButton").addEventListener("click", () => {
      clearAutoAdvance();
      const availableLevels = getAvailableLevels([...completed].map(index => index + 1));
      if (availableLevels.includes(levelIndex)) {
        levelIndex -= 1;
        renderLevel();
      }
    });
    document.getElementById("nextButton").addEventListener("click", () => {
      advanceToNextLevel();
    });
    document.getElementById("resetButton").addEventListener("click", () => {
      clearAutoAdvance();
      const level = LEVELS[levelIndex];
      answerGrid = emptyGrid(level.puzzleRows, level.puzzleColumns);
      paintBoard(answerElement, answerGrid, true, document.getElementById("answerLabel"), text, text.answer, text.answer);
      resizeMatrices();
      setMessage("cleared");
    });
    document.getElementById("checkButton").addEventListener("click", () => {
      const level = LEVELS[levelIndex];
      if (isCorrect(answerGrid, level.answer)) {
        completed.add(levelIndex);
        updateLevelOptions();
        updateNavigation();
        if (levelIndex === LEVELS.length - 1) {
          setMessage("solvedAll", "success");
        } else {
          setMessage("correct", "success");
        }
        persistProgress();
        if (levelIndex < LEVELS.length - 1) scheduleAutoAdvance();
      } else {
        setMessage("incorrect", "error");
      }
    });

    languageElement.addEventListener("change", () => {
      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, languageElement.value);
        languageWarning = false;
      } catch (error) {
        if (!isStorageError(error)) throw error;
        languageWarning = true;
      }
      applyLanguage();
    });
    renderLevel();
  }

  return {
    SIZE: DEFAULT_SIZE,
    LEVEL_COUNT,
    COLORS,
    COLOR_COMPONENTS,
    parseProgress,
    getAvailableLevels,
    SHAPES,
    LEVELS,
    buildGrid,
    applyRule,
    applyTileRules,
    mixColors,
    isCorrect,
    describeRule,
    start
  };
}));

if (typeof document !== "undefined" && document.getElementById("levelSelect")) {
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.documentElement.dataset.tileTransformStarted) {
      document.documentElement.dataset.tileTransformStarted = "true";
      globalThis.TileTransform.start();
    }
  });
}
