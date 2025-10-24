import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

// Create empty 6x7 board
function createEmptyBoard() {
  return Array(6).fill(null).map(() => Array(7).fill(null));
}

// Check for win condition - improved to check all 4 directions properly
function checkWin(board: any[][], row: number, col: number, player: "red" | "yellow") {
  const directions = [
    [0, 1],   // horizontal (left-right)
    [1, 0],   // vertical (up-down)
    [1, 1],   // diagonal (top-left to bottom-right)
    [1, -1],  // diagonal (top-right to bottom-left)
  ];

  for (const [dr, dc] of directions) {
    const cells = [[row, col]];
    
    // Check in positive direction
    for (let i = 1; i < 4; i++) {
      const newRow = row + dr * i;
      const newCol = col + dc * i;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 7 && board[newRow][newCol] === player) {
        cells.push([newRow, newCol]);
      } else {
        break;
      }
    }
    
    // Check in negative direction
    for (let i = 1; i < 4; i++) {
      const newRow = row - dr * i;
      const newCol = col - dc * i;
      if (newRow >= 0 && newRow < 6 && newCol >= 0 && newCol < 7 && board[newRow][newCol] === player) {
        cells.unshift([newRow, newCol]);
      } else {
        break;
      }
    }
    
    if (cells.length >= 4) {
      return cells.map(([r, c]) => ({ row: r, col: c }));
    }
  }
  
  return null;
}

// Check if board is full (draw)
function isBoardFull(board: any[][]) {
  return board[0].every(cell => cell !== null);
}

// Bot AI functions
function evaluateWindow(window: any[], piece: "red" | "yellow") {
  let score = 0;
  const oppPiece = piece === "red" ? "yellow" : "red";
  
  const pieceCount = window.filter(cell => cell === piece).length;
  const emptyCount = window.filter(cell => cell === null).length;
  const oppCount = window.filter(cell => cell === oppPiece).length;
  
  if (pieceCount === 4) {
    score += 100;
  } else if (pieceCount === 3 && emptyCount === 1) {
    score += 10;
  } else if (pieceCount === 2 && emptyCount === 2) {
    score += 2;
  }
  
  if (oppCount === 3 && emptyCount === 1) {
    score -= 80; // Block opponent
  }
  
  return score;
}

function scorePosition(board: any[][], piece: "red" | "yellow") {
  let score = 0;
  
  // Score center column
  const centerArray = board.map(row => row[3]);
  const centerCount = centerArray.filter(cell => cell === piece).length;
  score += centerCount * 3;
  
  // Score horizontal
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      const window = [board[r][c], board[r][c+1], board[r][c+2], board[r][c+3]];
      score += evaluateWindow(window, piece);
    }
  }
  
  // Score vertical
  for (let c = 0; c < 7; c++) {
    for (let r = 0; r < 3; r++) {
      const window = [board[r][c], board[r+1][c], board[r+2][c], board[r+3][c]];
      score += evaluateWindow(window, piece);
    }
  }
  
  // Score positive diagonal
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const window = [board[r][c], board[r+1][c+1], board[r+2][c+2], board[r+3][c+3]];
      score += evaluateWindow(window, piece);
    }
  }
  
  // Score negative diagonal
  for (let r = 0; r < 3; r++) {
    for (let c = 3; c < 7; c++) {
      const window = [board[r][c], board[r+1][c-1], board[r+2][c-2], board[r+3][c-3]];
      score += evaluateWindow(window, piece);
    }
  }
  
  return score;
}

function isValidLocation(board: any[][], col: number) {
  return board[0][col] === null;
}

function getNextOpenRow(board: any[][], col: number) {
  for (let r = 5; r >= 0; r--) {
    if (board[r][col] === null) {
      return r;
    }
  }
  return -1;
}

function getValidLocations(board: any[][]) {
  const validLocations = [];
  for (let col = 0; col < 7; col++) {
    if (isValidLocation(board, col)) {
      validLocations.push(col);
    }
  }
  return validLocations;
}

function minimax(board: any[][], depth: number, alpha: number, beta: number, maximizingPlayer: boolean, piece: "red" | "yellow"): [number | null, number] {
  const validLocations = getValidLocations(board);
  const isTerminal = validLocations.length === 0 || checkWin(board, -1, -1, "red") || checkWin(board, -1, -1, "yellow");
  
  if (depth === 0 || isTerminal) {
    if (isTerminal) {
      // Check for wins by simulating each valid move
      for (const col of validLocations) {
        const row = getNextOpenRow(board, col);
        if (row >= 0) {
          const tempBoard = board.map(r => [...r]);
          tempBoard[row][col] = "yellow"; // Bot is yellow
          if (checkWin(tempBoard, row, col, "yellow")) {
            return [null, 100000000000000];
          }
          tempBoard[row][col] = "red"; // Player is red
          if (checkWin(tempBoard, row, col, "red")) {
            return [null, -10000000000000];
          }
        }
      }
      return [null, 0];
    } else {
      return [null, scorePosition(board, piece)];
    }
  }
  
  if (maximizingPlayer) {
    let value = -Infinity;
    let column = validLocations[Math.floor(Math.random() * validLocations.length)];
    
    for (const col of validLocations) {
      const row = getNextOpenRow(board, col);
      const tempBoard = board.map(r => [...r]);
      tempBoard[row][col] = piece;
      
      const [, newScore] = minimax(tempBoard, depth - 1, alpha, beta, false, piece);
      if (newScore > value) {
        value = newScore;
        column = col;
      }
      alpha = Math.max(alpha, value);
      if (alpha >= beta) {
        break;
      }
    }
    return [column, value];
  } else {
    let value = Infinity;
    let column = validLocations[Math.floor(Math.random() * validLocations.length)];
    
    for (const col of validLocations) {
      const row = getNextOpenRow(board, col);
      const tempBoard = board.map(r => [...r]);
      tempBoard[row][col] = piece === "red" ? "yellow" : "red";
      
      const [, newScore] = minimax(tempBoard, depth - 1, alpha, beta, true, piece);
      if (newScore < value) {
        value = newScore;
        column = col;
      }
      beta = Math.min(beta, value);
      if (alpha >= beta) {
        break;
      }
    }
    return [column, value];
  }
}

function getBotMove(board: any[][], difficulty: "easy" | "medium" | "hard") {
  const validLocations = getValidLocations(board);
  
  if (validLocations.length === 0) {
    return -1;
  }
  
  // Easy: Random move
  if (difficulty === "easy") {
    return validLocations[Math.floor(Math.random() * validLocations.length)];
  }
  
  // Medium: Look 1-2 moves ahead
  if (difficulty === "medium") {
    const [col] = minimax(board, 2, -Infinity, Infinity, true, "yellow");
    return col !== null ? col : validLocations[0];
  }
  
  // Hard: Look 4-5 moves ahead
  const [col] = minimax(board, 5, -Infinity, Infinity, true, "yellow");
  return col !== null ? col : validLocations[0];
}

export const createGame = mutation({
  args: { 
    gameMode: v.optional(v.union(v.literal("multiplayer"), v.literal("bot"))),
    botDifficulty: v.optional(v.union(v.literal("easy"), v.literal("medium"), v.literal("hard")))
  },
  handler: async (ctx, args) => {
    const gameId = await ctx.db.insert("games", {
      board: createEmptyBoard(),
      currentPlayer: "red",
      status: args.gameMode === "bot" ? "playing" : "waiting",
      gameMode: args.gameMode || "multiplayer",
      botDifficulty: args.botDifficulty,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
    return gameId;
  },
});

export const joinGame = mutation({
  args: { 
    gameId: v.id("games"), 
    playerId: v.id("players") 
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    const player = await ctx.db.get(args.playerId);
    
    if (!game || !player) {
      throw new Error("Game or player not found");
    }

    if (game.status !== "waiting") {
      throw new Error("Game is not available to join");
    }

    // Assign player to red or yellow
    if (!game.redPlayer) {
      await ctx.db.patch(args.gameId, {
        redPlayer: args.playerId,
        updatedAt: Date.now(),
      });
      await ctx.db.patch(args.playerId, {
        gameId: args.gameId,
        color: "red",
      });
    } else if (!game.yellowPlayer) {
      await ctx.db.patch(args.gameId, {
        yellowPlayer: args.playerId,
        status: "playing",
        updatedAt: Date.now(),
      });
      await ctx.db.patch(args.playerId, {
        gameId: args.gameId,
        color: "yellow",
      });
    } else {
      throw new Error("Game is full");
    }

    return args.gameId;
  },
});

export const makeMove = mutation({
  args: {
    gameId: v.id("games"),
    playerId: v.id("players"),
    column: v.number(),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    const player = await ctx.db.get(args.playerId);
    
    if (!game || !player) {
      throw new Error("Game or player not found");
    }

    if (game.status !== "playing") {
      throw new Error("Game is not in playing state");
    }

    const gameMode = game.gameMode || "multiplayer"; // Default to multiplayer for existing games

    // For bot games, player is always red
    if (gameMode === "bot") {
      if (game.currentPlayer !== "red") {
        throw new Error("Not your turn");
      }
    } else {
      // Check if it's the player's turn in multiplayer
      const isRedPlayer = game.redPlayer === args.playerId;
      const isYellowPlayer = game.yellowPlayer === args.playerId;
      
      if (!isRedPlayer && !isYellowPlayer) {
        throw new Error("Player is not in this game");
      }

      const playerColor = isRedPlayer ? "red" : "yellow";
      if (game.currentPlayer !== playerColor) {
        throw new Error("Not your turn");
      }
    }

    // Check if column is valid and not full
    if (args.column < 0 || args.column >= 7) {
      throw new Error("Invalid column");
    }

    const board = game.board;
    if (board[0][args.column] !== null) {
      throw new Error("Column is full");
    }

    // Find the lowest empty row in the column
    let row = 5;
    while (row >= 0 && board[row][args.column] !== null) {
      row--;
    }

    if (row < 0) {
      throw new Error("Column is full");
    }

    // Make the move
    const newBoard = board.map(r => [...r]);
    const playerColor = gameMode === "bot" ? "red" : (game.redPlayer === args.playerId ? "red" : "yellow");
    newBoard[row][args.column] = playerColor;

    // Check for win
    const winningCells = checkWin(newBoard, row, args.column, playerColor);
    const isDraw = !winningCells && isBoardFull(newBoard);
    
    const updates: any = {
      board: newBoard,
      currentPlayer: playerColor === "red" ? "yellow" : "red",
      lastMove: {
        row,
        col: args.column,
        player: playerColor,
      },
      updatedAt: Date.now(),
    };

    if (winningCells) {
      updates.status = "finished";
      updates.winner = playerColor;
      updates.winningCells = winningCells;
    } else if (isDraw) {
      updates.status = "finished";
      updates.winner = "draw";
    }

    await ctx.db.patch(args.gameId, updates);
    
    return { 
      success: true, 
      winner: winningCells ? playerColor : isDraw ? "draw" : null,
      needsBotMove: gameMode === "bot" && !winningCells && !isDraw
    };
  },
});

export const makeBotMove = mutation({
  args: {
    gameId: v.id("games"),
  },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    
    const gameMode = game?.gameMode || "multiplayer";
    if (!game || gameMode !== "bot" || game.status !== "playing" || game.currentPlayer !== "yellow") {
      return { success: false };
    }
    
    const botColumn = getBotMove(game.board, game.botDifficulty || "hard");
    
    if (botColumn < 0) {
      return { success: false };
    }
    
    const botRow = getNextOpenRow(game.board, botColumn);
    if (botRow < 0) {
      return { success: false };
    }
    
    const botBoard = game.board.map(r => [...r]);
    botBoard[botRow][botColumn] = "yellow";
    
    const botWinningCells = checkWin(botBoard, botRow, botColumn, "yellow");
    const botIsDraw = !botWinningCells && isBoardFull(botBoard);
    
    const botUpdates: any = {
      board: botBoard,
      currentPlayer: "red",
      lastMove: {
        row: botRow,
        col: botColumn,
        player: "yellow",
      },
      updatedAt: Date.now(),
    };
    
    if (botWinningCells) {
      botUpdates.status = "finished";
      botUpdates.winner = "yellow";
      botUpdates.winningCells = botWinningCells;
    } else if (botIsDraw) {
      botUpdates.status = "finished";
      botUpdates.winner = "draw";
    }
    
    await ctx.db.patch(args.gameId, botUpdates);
    
    return { 
      success: true, 
      winner: botWinningCells ? "yellow" : botIsDraw ? "draw" : null 
    };
  },
});

export const getGame = query({
  args: { gameId: v.id("games") },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.gameId);
    if (!game) return null;

    const redPlayer = game.redPlayer ? await ctx.db.get(game.redPlayer) : null;
    const yellowPlayer = game.yellowPlayer ? await ctx.db.get(game.yellowPlayer) : null;

    return {
      ...game,
      redPlayerName: redPlayer?.name,
      yellowPlayerName: yellowPlayer?.name,
    };
  },
});

export const getAvailableGames = query({
  args: {},
  handler: async (ctx) => {
    const games = await ctx.db
      .query("games")
      .withIndex("by_status", (q) => q.eq("status", "waiting"))
      .filter((q) => q.or(
        q.eq(q.field("gameMode"), "multiplayer"),
        q.eq(q.field("gameMode"), undefined) // Handle existing games without gameMode
      ))
      .order("desc")
      .take(10);

    const gamesWithPlayers = await Promise.all(
      games.map(async (game) => {
        const redPlayer = game.redPlayer ? await ctx.db.get(game.redPlayer) : null;
        return {
          ...game,
          redPlayerName: redPlayer?.name,
          playersCount: (game.redPlayer ? 1 : 0) + (game.yellowPlayer ? 1 : 0),
        };
      })
    );

    return gamesWithPlayers;
  },
});

export const leaveGame = mutation({
  args: {
    playerId: v.id("players"),
  },
  handler: async (ctx, args) => {
    const player = await ctx.db.get(args.playerId);
    if (!player || !player.gameId) return;

    const game = await ctx.db.get(player.gameId);
    if (!game) return;

    // If game is still waiting or playing, end it
    if (game.status === "waiting" || game.status === "playing") {
      await ctx.db.patch(player.gameId, {
        status: "finished",
        winner: player.color === "red" ? "yellow" : "red",
        updatedAt: Date.now(),
      });
    }

    // Remove player from game
    await ctx.db.patch(args.playerId, {
      gameId: undefined,
      color: undefined,
    });
  },
});