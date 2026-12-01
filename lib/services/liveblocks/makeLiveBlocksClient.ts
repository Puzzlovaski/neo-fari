import { createClient } from "@liveblocks/client";

export const LIVEBLOCKS_PUBLIC_KEY = import.meta.env
  ?.VITE_LIVEBLOCKS_PUBLIC_KEY;

export function makeLiveBlocksClient() {
  if (!LIVEBLOCKS_PUBLIC_KEY) {
    throw new Error(
      "Missing VITE_LIVEBLOCKS_PUBLIC_KEY env var. Set it in .env (local) or in Netlify's site environment variables."
    );
  }

  return createClient({
    publicApiKey: LIVEBLOCKS_PUBLIC_KEY,
  });
}
