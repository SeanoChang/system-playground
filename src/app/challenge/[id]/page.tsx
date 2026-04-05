import { CHALLENGE_MAP } from "@/data/challenges";
import { notFound } from "next/navigation";
import { PlaygroundClient } from "./PlaygroundClient";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PlaygroundPage({ params }: Props) {
  const { id } = await params;
  const challenge = CHALLENGE_MAP.get(id);
  if (!challenge) notFound();
  return <PlaygroundClient challenge={challenge} />;
}

export function generateStaticParams() {
  return Array.from(CHALLENGE_MAP.keys()).map((id) => ({ id }));
}
