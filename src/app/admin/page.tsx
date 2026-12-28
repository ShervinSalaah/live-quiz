"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useGameState } from "@/hooks/useGameState";

export default function AdminPage() {
  const game = useGameState();
  const [passcode, setPasscode] = useState("");
  const [unlocked, setUnlocked] = useState(false);

  if (!unlocked) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-950 text-white p-6">
        <div className="space-y-3 w-full max-w-xs">
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Admin passcode"
            className="w-full px-4 py-3 rounded-xl text-slate-900 bg-white"
          />
          <button
            onClick={() => {
              if (passcode === process.env.NEXT_PUBLIC_QUIZ_ADMIN_PIN) setUnlocked(true);
            }}
            className="w-full py-3 rounded-xl bg-blue-600 font-semibold"
          >
            Unlock
          </button>
        </div>
      </main>
    );
  }

  async function updateState(patch: Record<string, unknown>) {
    await supabase
      .from("game_state")
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq("id", 1);
  }

  const nextIdx = (game?.current_question_index ?? -1) + 1;

  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-950 text-white p-6">
      <div className="text-slate-400 text-lg">
        Round {game?.round ?? 1} · Index {game?.current_question_index ?? -1} · Status{" "}
        <strong className="text-white">{game?.status}</strong>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full max-w-md">
        <button
          onClick={() =>
            updateState({
              current_question_index: nextIdx,
              status: "question",
              question_started_at: new Date().toISOString(),
            })
          }
          className="p-6 rounded-2xl bg-blue-600 text-xl font-bold"
        >
          Next Question
        </button>

        <button
          onClick={() => updateState({ status: "locked" })}
          className="p-6 rounded-2xl bg-amber-600 text-xl font-bold"
        >
          Lock Answers
        </button>

        <button
          onClick={() => updateState({ status: "leaderboard" })}
          className="p-6 rounded-2xl bg-emerald-600 text-xl font-bold"
        >
          Show Leaderboard
        </button>

        <button
          onClick={() => updateState({ current_question_index: 999, status: "leaderboard" })}
          className="p-6 rounded-2xl bg-purple-600 text-xl font-bold"
        >
          Round Podium
        </button>
      </div>

      <div className="flex gap-3 mt-4">
        <button
          onClick={() => updateState({ round: 1, current_question_index: -1, status: "lobby" })}
          className="px-4 py-2 rounded-xl bg-slate-800"
        >
          Reset Round 1 Lobby
        </button>
        <button
          onClick={() => updateState({ round: 2, current_question_index: -1, status: "lobby" })}
          className="px-4 py-2 rounded-xl bg-slate-800"
        >
          Start Round 2 Lobby
        </button>

        <button
  onClick={() => updateState({ round: 1, current_question_index: -1, status: "welcome" })}
  className="px-4 py-2 rounded-xl bg-neutral-800 border border-neutral-700 text-white"
>
  Show Welcome Screen
</button>

<button
  onClick={() => updateState({ current_question_index: -1, status: "lobby" })}
  className="px-4 py-2 rounded-xl bg-yellow-400 text-neutral-950 font-bold"
>
  Quiz Time!
</button>

      </div>
    </main>
  );
}
