import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

// Create empty 6x7 board
function createEmptyBoard() {
  return Array(6).fill(null).map(() => Array(7).fill(null));
}

// Check for win condition
function checkWin(board: any[][], row: number, col: number, player: "red" | "yellow") {
  const directions = [
    [0, 1],   // horizontal
    [1, 0],   // vertical
    [1, 1],   // diagonal /
    [1, -1],  // diagonal \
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

export const createGame = mutation({
  args: {},
  handler: async (ctx) => {
    const gameId = await ctx.db.insert("games", {
      board: createEmptyBoard(),
      currentPlayer: "red",
      status: "waiting",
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

    // Check if it's the player's turn
    const isRedPlayer = game.redPlayer === args.playerId;
    const isYellowPlayer = game.yellowPlayer === args.playerId;
    
    if (!isRedPlayer && !isYellowPlayer) {
      throw new Error("Player is not in this game");
    }

    const playerColor = isRedPlayer ? "red" : "yellow";
    if (game.currentPlayer !== playerColor) {
      throw new Error("Not your turn");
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
    return { success: true, winner: winningCells ? playerColor : isDraw ? "draw" : null };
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