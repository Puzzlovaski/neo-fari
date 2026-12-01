#!/usr/bin/env node
// MCP server that lets an AI act as a scoped "co-DM" on a running Fari /play
// room: it can read the live scene (including anything the GM marked
// private) and create/update index cards. Writes are NOT applied directly
// to Liveblocks storage — they are broadcast as a "co-dm-upsert-index-card"
// player event that the GM's own browser tab receives and applies locally
// (see lib/routes/Play/PlayRoute.tsx in the main app). This mirrors how the
// app already lets ordinary players send interactions, so the GM's tab
// stays the single source of truth and nothing can be clobbered by a second
// "owner" pushing storage directly.
//
// The GM's /play tab must be open and connected to the room for writes to
// take effect. Reads work regardless, since Fari syncs the *entire* scene/
// session object into room storage and only hides the private parts in the
// UI — there is no server-side access control to bypass.

import { randomUUID } from "node:crypto";
import { createClient } from "@liveblocks/client";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Same public key the fari-app web bundle ships
// (lib/services/liveblocks/makeLiveBlocksClient.ts) — not a secret, it's
// already shipped to every browser that loads the app. Must point at the
// same Liveblocks project as the deployed web app or rooms won't match.
const LIVEBLOCKS_PUBLIC_KEY = process.env.VITE_LIVEBLOCKS_PUBLIC_KEY;

if (!LIVEBLOCKS_PUBLIC_KEY) {
  throw new Error(
    "Missing VITE_LIVEBLOCKS_PUBLIC_KEY env var. Set it in .mcp.json's " +
      "fari-co-dm.env, matching the key the web app uses."
  );
}

const client = createClient({ publicApiKey: LIVEBLOCKS_PUBLIC_KEY });

/**
 * Enter a room, run fn once storage has loaded, then leave. Reused for every
 * tool call instead of keeping a persistent connection so a stuck/slow MCP
 * client can never hold a room connection open indefinitely.
 */
async function withRoom(roomId, fn) {
  const { room, leave } = client.enterRoom(roomId, { initialPresence: {} });
  try {
    room.connect();
    await room.getStorage();
    return await fn(room);
  } finally {
    leave();
  }
}

function buildBlocks(args) {
  const blocks = [];

  for (const aspect of args.aspects ?? []) {
    blocks.push({
      id: randomUUID(),
      type: "Text",
      label: "Aspect",
      value: aspect,
      meta: {},
    });
  }

  for (const skill of args.skills ?? []) {
    blocks.push({
      id: randomUUID(),
      type: "Skill",
      label: skill.name,
      value: String(skill.rating),
      meta: {},
    });
  }

  for (const track of args.stressTracks ?? []) {
    blocks.push({
      id: randomUUID(),
      type: "SlotTracker",
      label: track.name,
      value: Array.from({ length: track.boxes }, (_, i) => ({
        label: String(i + 1),
        checked: false,
      })),
      meta: {},
    });
  }

  for (const stunt of args.stunts ?? []) {
    blocks.push({
      id: randomUUID(),
      type: "Text",
      label: "Stunt",
      value: stunt,
      meta: {},
    });
  }

  for (const note of args.notes ?? []) {
    blocks.push({
      id: randomUUID(),
      type: "InfoText",
      label: undefined,
      value: note,
      meta: {},
    });
  }

  return blocks;
}

const server = new McpServer({ name: "fari-co-dm", version: "1.0.0" });

server.registerTool(
  "get_scene",
  {
    description:
      "Read the live state of a Fari /play room: the current scene (including GM-private index cards), the session roster (including private NPCs), characters, and recent chat. Fari syncs the whole state into the room, and only hides private parts in its own UI, so this returns everything the GM can see. Call this before creating or editing cards so you don't duplicate or contradict what's already on the table.",
    inputSchema: {
      roomId: z
        .string()
        .describe(
          "The Fari room/session id — the GUID at the end of the GM's share link, e.g. https://.../play/join/<roomId>."
        ),
    },
  },
  async ({ roomId }) => {
    const data = await withRoom(roomId, async (room) => {
      const { root } = await room.getStorage();
      return {
        scene: root.get("scene") ?? null,
        session: root.get("session") ?? null,
        chat: root.get("chat") ?? null,
        characters: root.get("characters") ?? null,
      };
    });

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

server.registerTool(
  "upsert_index_card",
  {
    description:
      "Create or update an index card (e.g. a Fate Core monster/NPC stat card, a scene aspect) in a Fari /play room. This broadcasts the change to the GM's browser tab, which applies it and syncs it to the room — the GM's tab must be open and connected for the card to actually appear. Omit `id` to create a new card; pass an existing card's id (from get_scene) to update it in place.",
    inputSchema: {
      roomId: z
        .string()
        .describe("The Fari room/session id (see get_scene)."),
      cardType: z
        .enum(["public", "private"])
        .default("public")
        .describe(
          "'private' puts it in the GM-only section (hidden from players in the Fari UI); 'public' is visible to everyone."
        ),
      id: z
        .string()
        .optional()
        .describe("Existing card id to update. Omit to create a new card."),
      title: z.string().describe("Card title, e.g. the monster's name."),
      titleLabel: z
        .string()
        .optional()
        .describe('Small label above the title, e.g. "NPC" or "Monster".'),
      color: z
        .string()
        .optional()
        .describe("Hex color for the card, e.g. #f28b82 (red)."),
      aspects: z
        .array(z.string())
        .optional()
        .describe("Fate Core aspects, each becomes its own line on the card."),
      skills: z
        .array(z.object({ name: z.string(), rating: z.number() }))
        .optional()
        .describe('Fate Core skills, e.g. { name: "Fight", rating: 3 }.'),
      stressTracks: z
        .array(z.object({ name: z.string(), boxes: z.number() }))
        .optional()
        .describe('Stress tracks, e.g. { name: "Stress", boxes: 3 }.'),
      stunts: z.array(z.string()).optional(),
      notes: z
        .array(z.string())
        .optional()
        .describe("Freeform GM notes, rendered as plain info text."),
    },
  },
  async (args) => {
    const indexCard = {
      id: args.id ?? randomUUID(),
      titleLabel: args.titleLabel ?? "NPC",
      title: args.title,
      color: args.color ?? "#f28b82",
      playedDuringTurn: false,
      pinned: false,
      blocks: buildBlocks(args),
      subCards: [],
      sub: false,
    };

    await withRoom(args.roomId, async (room) => {
      room.broadcastEvent(
        {
          type: "co-dm-upsert-index-card",
          payload: { indexCardType: args.cardType, indexCard },
        },
        { shouldQueueEventIfNotReady: true }
      );
      // Give the event a moment to actually flush over the socket before
      // we tear the connection back down.
      await new Promise((resolve) => setTimeout(resolve, 300));
    });

    return {
      content: [
        {
          type: "text",
          text:
            `Broadcast co-dm-upsert-index-card (${args.cardType}) to room ${args.roomId}. ` +
            `The GM's /play tab must be open and connected for this to appear — it applies the change locally and syncs it, this server never writes storage directly.\n\n` +
            JSON.stringify(indexCard, null, 2),
        },
      ],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
