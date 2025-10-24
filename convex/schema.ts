import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  games: defineTable({
    board: v.array(v.array(v.union(v.literal("red"), v.literal("yellow"), v.null()))),
    currentPlayer: v.union(v.literal("red"), v.literal("yellow")),
    status: v.union(
      v.literal("waiting"),
      v.literal("playing"), 
      v.literal("finished")
    ),
    winner: v.optional(v.union(v.literal("red"), v.literal("yellow"), v.literal("draw"))),
    winningCells: v.optional(v.array(v.object({ row: v.number(), col: v.number() }))),
    redPlayer: v.optional(v.id("players")),
    yellowPlayer: v.optional(v.id("players")),
    gameMode: v.optional(v.union(v.literal("multiplayer"), v.literal("bot"))),
    botDifficulty: v.optional(v.union(v.literal("easy"), v.literal("medium"), v.literal("hard"))),
    lastMove: v.optional(v.object({
      row: v.number(),
      col: v.number(),
      player: v.union(v.literal("red"), v.literal("yellow"))
    })),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_status", ["status"])
    .index("by_mode", ["gameMode"]),

  players: defineTable({
    name: v.string(),
    color: v.optional(v.union(v.literal("red"), v.literal("yellow"))),
    gameId: v.optional(v.id("games")),
    isOnline: v.boolean(),
    lastSeen: v.number(),
  }).index("by_online", ["isOnline"])
    .index("by_game", ["gameId"]),
});