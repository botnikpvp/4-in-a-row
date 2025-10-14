import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const createPlayer = mutation({
  args: { name: v.string() },
  handler: async (ctx, args) => {
    const playerId = await ctx.db.insert("players", {
      name: args.name,
      isOnline: true,
      lastSeen: Date.now(),
    });
    return playerId;
  },
});

export const updatePlayerStatus = mutation({
  args: { 
    playerId: v.id("players"),
    isOnline: v.boolean(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.playerId, {
      isOnline: args.isOnline,
      lastSeen: Date.now(),
    });
  },
});

export const getPlayer = query({
  args: { playerId: v.id("players") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.playerId);
  },
});

export const getOnlinePlayers = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("players")
      .withIndex("by_online", (q) => q.eq("isOnline", true))
      .collect();
  },
});