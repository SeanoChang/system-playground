import type { Challenge } from "@/engine/types";
import urlShortener from "./url-shortener.json";
import chatSystem from "./chat-system.json";
import newsFeed from "./news-feed.json";

export const CHALLENGES: Challenge[] = [
  urlShortener as Challenge,
  chatSystem as Challenge,
  newsFeed as Challenge,
];

export const CHALLENGE_MAP = new Map(
  CHALLENGES.map((c) => [c.id, c])
);
