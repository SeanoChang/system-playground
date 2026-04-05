import type { Challenge } from "@/engine/types";
import urlShortener from "./url-shortener.json";
import chatSystem from "./chat-system.json";
import newsFeed from "./news-feed.json";
import rateLimiter from "./rate-limiter.json";
import notificationSystem from "./notification-system.json";
import videoStreaming from "./video-streaming.json";
import rideSharing from "./ride-sharing.json";
import eCommerce from "./e-commerce.json";

export const CHALLENGES: Challenge[] = [
  urlShortener as Challenge,
  chatSystem as Challenge,
  newsFeed as Challenge,
  rateLimiter as Challenge,
  notificationSystem as Challenge,
  videoStreaming as Challenge,
  rideSharing as Challenge,
  eCommerce as Challenge,
];

export const CHALLENGE_MAP = new Map(
  CHALLENGES.map((c) => [c.id, c])
);
