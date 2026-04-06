import type { Challenge } from "@/engine/types";
import urlShortener from "./url-shortener.json";
import chatSystem from "./chat-system.json";
import newsFeed from "./news-feed.json";
import rateLimiter from "./rate-limiter.json";
import notificationSystem from "./notification-system.json";
import videoStreaming from "./video-streaming.json";
import rideSharing from "./ride-sharing.json";
import eCommerce from "./e-commerce.json";
import mlServing from "./ml-serving.json";
import ragPipeline from "./rag-pipeline.json";
import featureStore from "./feature-store.json";
import aiAgentPlatform from "./ai-agent-platform.json";
import mlTrainingPipeline from "./ml-training-pipeline.json";

export const CHALLENGES: Challenge[] = [
  urlShortener as Challenge,
  chatSystem as Challenge,
  newsFeed as Challenge,
  rateLimiter as Challenge,
  notificationSystem as Challenge,
  videoStreaming as Challenge,
  rideSharing as Challenge,
  eCommerce as Challenge,
  mlServing as Challenge,
  ragPipeline as Challenge,
  featureStore as Challenge,
  aiAgentPlatform as Challenge,
  mlTrainingPipeline as Challenge,
];

export const CHALLENGE_MAP = new Map(
  CHALLENGES.map((c) => [c.id, c])
);
