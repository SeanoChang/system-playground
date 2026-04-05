import { CHALLENGES } from "@/data/challenges";
import { Header } from "@/components/ui/Header";
import { ChallengeCard } from "@/components/ui/ChallengeCard";

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <Header />
      <main className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h1 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
            Challenges
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Design a system, compile it, and see if it survives real-world scenarios.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {CHALLENGES.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </div>
      </main>
    </div>
  );
}
