import { CHALLENGES } from "@/data/challenges";
import { Header } from "@/components/ui/Header";
import { ChallengeGrid } from "@/components/ui/ChallengeGrid";

export default function Home() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)]">
      <Header />
      <main className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-[14px] font-semibold text-[var(--text-primary)] mb-1">
            Challenges
          </h1>
          <p className="text-[12px] text-[var(--text-secondary)]">
            Design a system, compile it, and see if it survives real-world scenarios.
          </p>
        </div>

        <ChallengeGrid challenges={CHALLENGES} />
      </main>
    </div>
  );
}
