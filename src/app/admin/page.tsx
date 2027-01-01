"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useGameState } from "@/hooks/useGameState";

const TOTAL_QUESTIONS_PER_ROUND = 10;

const STATUS_LABELS: Record<string, string> = {
  welcome: "Entrance Welcome",
  lobby: "Quiz Time (Waiting)",
  question: "Question Live",
  locked: "Answers Locked",
  leaderboard: "Leaderboard",
};

export default function AdminPage() {
  const game = useGameState();
  const [passcode, setPasscode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!unlocked) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-950 text-white p-5">
        <div className="w-full max-w-sm rounded-3xl bg-neutral-900 border border-neutral-800 p-6 space-y-4">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-yellow-400">
            UGAP Host Control
          </p>
          <h1 className="text-2xl font-black">Admin Sign In</h1>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter admin PIN"
            className="w-full px-4 py-3.5 rounded-xl text-neutral-950 bg-white text-base outline-none"
          />
          <button
            onClick={() => {
              if (passcode === process.env.NEXT_PUBLIC_QUIZ_ADMIN_PIN) {
                setUnlocked(true);
              } else {
                setStatusMsg("Wrong PIN.");
              }
            }}
            className="w-full py-3.5 rounded-xl bg-yellow-400 text-neutral-950 font-black text-base"
          >
            Unlock Controls
          </button>
          {statusMsg && <p className="text-sm text-rose-400">{statusMsg}</p>}
        </div>
      </main>
    );
  }

  async function updateState(patch: Record<string, unknown>, label: string) {
    setBusy(true);
    setStatusMsg(null);

    const { data, error } = await supabase
      .from("game_state")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", 1)
      .select()
      .single();

    setBusy(false);

    if (error) {
      setStatusMsg(`Failed: ${error.message}`);
      return;
    }

    const qText =
      data.current_question_index === 999
        ? "Podium"
        : data.current_question_index < 0
          ? "Ready"
          : `Q${data.current_question_index + 1}`;
    setStatusMsg(`${label} → Round ${data.round}, ${qText}`);
  }

  const currentRound = game?.round ?? 1;
  const currentIdx = game?.current_question_index ?? -1;
  const isAtLastQuestion = currentIdx >= TOTAL_QUESTIONS_PER_ROUND - 1 && currentIdx !== 999;
  const nextIdx = currentIdx < 0 || currentIdx === 999 ? 0 : currentIdx + 1;
  const canGoPrev =
    (currentIdx > 0 && currentIdx !== 999) ||
    currentIdx === 999 ||
    game?.status === "locked" ||
    game?.status === "leaderboard";
  const prevIdx =
    currentIdx === 999
      ? TOTAL_QUESTIONS_PER_ROUND - 1
      : currentIdx > 0
        ? currentIdx - 1
        : 0;
  const statusLabel = STATUS_LABELS[game?.status ?? "welcome"] ?? game?.status;

  return (
    <main className="min-h-screen bg-neutral-950 text-white p-4 pb-10">
      <div className="max-w-lg mx-auto space-y-4">
        {/* Live status bar */}
        <section className="rounded-3xl bg-neutral-900 border border-neutral-800 p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-yellow-400">
              UGAP Host Remote
            </p>
            <h1 className="text-xl font-black mt-0.5">{statusLabel}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy || !canGoPrev}
              onClick={() =>
                updateState(
                  {
                    current_question_index: prevIdx,
                    status: "question",
                    question_started_at: new Date().toISOString(),
                  },
                  `Back to Q${prevIdx + 1}`
                )
              }
              title="Go to previous question"
              className="px-2.5 py-1.5 rounded-full bg-neutral-950 border border-neutral-700 text-xs font-bold text-neutral-300 hover:border-yellow-400/60 hover:text-yellow-400 disabled:opacity-35 cursor-pointer"
            >
              ← Prev Q
            </button>
            <span className="inline-block px-3.5 py-1.5 rounded-full bg-neutral-950 border border-neutral-700 text-sm font-bold text-yellow-400">
              Round {currentRound} ·{" "}
              {currentIdx === 999
                ? "End"
                : currentIdx < 0
                  ? "Ready"
                  : `Q${currentIdx + 1}/${TOTAL_QUESTIONS_PER_ROUND}`}
            </span>
          </div>
        </section>

        {/* Primary step-by-step buttons */}
        <section className="grid grid-cols-1 gap-3">
          {isAtLastQuestion ? (
            <button
              disabled={busy}
              onClick={() =>
                updateState(
                  { current_question_index: 999, status: "leaderboard" },
                  `Ended Round ${currentRound}`
                )
              }
              className="w-full py-5 px-5 rounded-2xl bg-yellow-400 text-neutral-950 text-left flex items-center justify-between active:scale-[0.99] disabled:opacity-50"
            >
              <div>
                <p className="text-xl font-black">End Round {currentRound}</p>
                <p className="text-sm font-semibold text-neutral-900/80">
                  All 10 questions done · Open Round {currentRound} podium
                </p>
              </div>
              <span className="text-2xl font-black">🏆</span>
            </button>
          ) : (
            <button
              disabled={busy}
              onClick={() =>
                updateState(
                  {
                    current_question_index: nextIdx,
                    status: "question",
                    question_started_at: new Date().toISOString(),
                  },
                  `Opened Question ${nextIdx + 1}`
                )
              }
              className="w-full py-5 px-5 rounded-2xl bg-yellow-400 text-neutral-950 text-left flex items-center justify-between active:scale-[0.99] disabled:opacity-50"
            >
              <div>
                <p className="text-xl font-black">Next Question (Q{nextIdx + 1})</p>
                <p className="text-sm font-semibold text-neutral-900/80">
                  Shows question on projector &amp; phones
                </p>
              </div>
              <span className="text-2xl font-black">→</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              disabled={busy}
              onClick={() => updateState({ status: "locked" }, "Locked answers")}
              className="p-4 rounded-2xl bg-neutral-900 border border-neutral-700 text-left active:scale-[0.99] disabled:opacity-50"
            >
              <p className="text-lg font-black text-white">Lock Answers</p>
              <p className="text-xs text-neutral-400 mt-1">Reveal right choice</p>
            </button>

            <button
              disabled={busy}
              onClick={() => updateState({ status: "leaderboard" }, "Opened leaderboard")}
              className="p-4 rounded-2xl bg-neutral-900 border border-neutral-700 text-left active:scale-[0.99] disabled:opacity-50"
            >
              <p className="text-lg font-black text-yellow-400">Leaderboard</p>
              <p className="text-xs text-neutral-400 mt-1">Top 10 this round</p>
            </button>
          </div>

          <button
            disabled={busy}
            onClick={() =>
              updateState({ current_question_index: 999, status: "leaderboard" }, "Opened podium")
            }
            className="w-full p-4 rounded-2xl bg-neutral-900 border border-neutral-700 text-left active:scale-[0.99] disabled:opacity-50"
          >
            <p className="text-lg font-black text-white">Round {currentRound} Final Podium</p>
            <p className="text-xs text-neutral-400 mt-1">Show final winners for this round</p>
          </button>
        </section>

        {/* Ceremony stage & round switches */}
        <section className="rounded-3xl bg-neutral-900 border border-neutral-800 p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-neutral-400">
            Stage &amp; Rounds
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              disabled={busy}
              onClick={() =>
                updateState(
                  { round: 1, current_question_index: -1, status: "welcome", question_started_at: null },
                  "Entrance Welcome"
                )
              }
              className="py-3.5 px-3 rounded-xl bg-neutral-950 border border-neutral-700 text-sm font-bold"
            >
              Entrance Welcome
            </button>

            <button
              disabled={busy}
              onClick={() =>
                updateState(
                  { current_question_index: -1, status: "lobby", question_started_at: null },
                  "Quiz Time holding"
                )
              }
              className="py-3.5 px-3 rounded-xl bg-neutral-950 border border-yellow-400/50 text-yellow-400 text-sm font-bold"
            >
              Quiz Time!
            </button>

            <button
              disabled={busy}
              onClick={() =>
                updateState(
                  { round: 1, current_question_index: -1, status: "lobby", question_started_at: null },
                  "Round 1 ready"
                )
              }
              className="py-3.5 px-3 rounded-xl bg-neutral-950 border border-neutral-800 text-sm font-semibold text-neutral-200"
            >
              Reset Round 1
            </button>

            <button
              disabled={busy}
              onClick={() =>
                updateState(
                  { round: 2, current_question_index: -1, status: "lobby", question_started_at: null },
                  "Round 2 ready"
                )
              }
              className="py-3.5 px-3 rounded-xl bg-neutral-950 border border-neutral-800 text-sm font-semibold text-neutral-200"
            >
              Start Round 2
            </button>
          </div>
        </section>

        {statusMsg && (
          <p className="text-center text-sm font-medium text-yellow-400 bg-neutral-900 border border-neutral-800 rounded-2xl py-2.5 px-4">
            {statusMsg}
          </p>
        )}
      </div>
    </main>
  );
}
