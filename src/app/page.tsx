"use client";

import { useEffect, useState } from "react";
import { supabase, Question } from "@/lib/supabase";
import { useGameState } from "@/hooks/useGameState";

const PLAYER_KEY = "zone_quiz_player_id";

export default function PlayerPage() {
  const game = useGameState();
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<{ is_correct: boolean; points_awarded: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Restore saved player ID, or clear it if the database was reset/truncated
  useEffect(() => {
    const saved = localStorage.getItem(PLAYER_KEY);
    if (!saved) return;

    supabase
      .from("players")
      .select("id")
      .eq("id", saved)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.id) {
          setPlayerId(data.id);
        } else {
          localStorage.removeItem(PLAYER_KEY);
          setPlayerId(null);
        }
      });
  }, []);

  // Reset per-question selection when round or question index changes
  useEffect(() => {
    setPicked(null);
    setResult(null);
    if (!game || game.current_question_index < 0 || game.current_question_index === 999) {
      setQuestion(null);
      return;
    }

    supabase
      .from("questions")
      .select("*")
      .eq("round", game.round)
      .eq("order_index", game.current_question_index)
      .single()
      .then(({ data }) => setQuestion((data as Question) ?? null));
  }, [game?.round, game?.current_question_index]);

  async function joinGame(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    const clean = name.trim();
    if (!clean) {
      setJoinError("Please enter your name.");
      return;
    }

    setJoining(true);
    const { data, error } = await supabase
      .from("players")
      .insert({ display_name: clean })
      .select("id")
      .single();
    setJoining(false);

    if (error) {
      console.error("Join failed:", error);
      setJoinError(error.message);
      return;
    }

    if (data) {
      localStorage.setItem(PLAYER_KEY, data.id);
      setPlayerId(data.id);
    }
  }

  async function handleSelect(idx: number) {
    if (!playerId || !question || picked !== null || submitting || game?.status !== "question") {
      return;
    }
    setPicked(idx);
    setSubmitting(true);
    const { data, error } = await supabase.rpc("submit_answer", {
      p_player_id: playerId,
      p_question_id: question.id,
      p_selected_index: idx,
    });
    setSubmitting(false);
    if (!error && Array.isArray(data) && data[0]) {
      setResult(data[0]);
    }
  }

  // 1. Name entry / check-in
  if (!playerId) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-neutral-950 text-white">
        <form
          onSubmit={joinGame}
          className="w-full max-w-sm space-y-4 rounded-3xl bg-neutral-900 border border-neutral-800 p-6"
        >
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-yellow-400">
            UGAP Felicitation Ceremony
          </p>
          <h1 className="text-2xl font-black">Join the Quiz</h1>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (or batch + name)"
            maxLength={40}
            className="w-full rounded-xl px-4 py-3 text-neutral-950 bg-white outline-none focus:ring-2 focus:ring-yellow-400"
          />
          <button
            disabled={joining}
            className="w-full rounded-xl py-3 font-bold bg-yellow-400 text-neutral-950 disabled:opacity-60"
          >
            {joining ? "Joining..." : "Join Quiz"}
          </button>
          {joinError && <p className="text-sm text-rose-400">{joinError}</p>}
        </form>
      </main>
    );
  }

  // 2. Entrance welcome message (before Quiz Time)
  if (!game || game.status === "welcome") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-neutral-950 text-white text-center relative overflow-hidden">
        <div className="absolute w-72 h-72 rounded-full bg-yellow-400/15 blur-3xl animate-pulse" />
        <div className="relative z-10 max-w-sm space-y-4">
          <p className="text-yellow-400 text-xs font-bold uppercase tracking-[0.25em]">
            UGAP Felicitation Ceremony
          </p>
          <h1 className="text-4xl font-black animate-bounce">Welcome!</h1>
          <p className="text-neutral-300 text-lg leading-relaxed">
            Congratulations on your university selection! Stay tuned until the end—we have fun quizzes and prizes waiting for the winners.
          </p>
        </div>
      </main>
    );
  }

  // 3. Quiz Time holding state (after admin clicks Quiz Time)
  if (game.status === "lobby" || game.current_question_index < 0) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-neutral-950 text-white text-center space-y-4">
        <div className="w-12 h-12 rounded-full border-4 border-neutral-800 border-t-yellow-400 animate-spin" />
        <h2 className="text-3xl font-black text-yellow-400">Quiz Time!</h2>
        <p className="text-neutral-300 text-lg">
          Look at the main screen and wait for Round {game?.round ?? 1} instructions.
        </p>
      </main>
    );
  }

  // 4. Round finished / podium
  if (game.current_question_index === 999) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-neutral-950 text-white text-center">
        <p className="text-2xl font-black">
          Round {game.round} complete! Check the <span className="text-yellow-400">main screen</span>.
        </p>
      </main>
    );
  }

  // 5. Locked or leaderboard feedback
  if (game.status === "leaderboard" || game.status === "locked") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-neutral-950 text-white text-center gap-3">
        {result ? (
          <>
            <p className="text-3xl font-black text-yellow-400">
              {result.is_correct ? `Correct! +${result.points_awarded}` : "Not quite!"}
            </p>
            <p className="text-neutral-400">Look at the projector for the leaderboard.</p>
          </>
        ) : (
          <p className="text-xl">Answers locked. Check the projector!</p>
        )}
      </main>
    );
  }

  // 6. Active question options
  return (
    <main className="min-h-screen flex flex-col justify-between p-4 bg-neutral-950 text-white">
      <div className="text-sm font-semibold text-neutral-400">
        <span className="text-yellow-400">UGAP</span> · Round {game.round} · Q{game.current_question_index + 1}
      </div>
      <h2 className="text-xl font-bold my-4">{question?.prompt ?? "Loading..."}</h2>
      <div className="grid grid-cols-1 gap-3">
        {question?.options.map((opt, idx) => {
          const isPicked = picked === idx;
          return (
            <button
              key={idx}
              disabled={picked !== null || submitting}
              onClick={() => handleSelect(idx)}
              className={`p-5 rounded-2xl text-left text-lg font-semibold border transition-colors ${
                isPicked
                  ? "bg-yellow-400 text-neutral-950 border-yellow-200"
                  : "bg-neutral-900 text-white border-neutral-800"
              }`}
            >
              <span className={isPicked ? "text-neutral-950 mr-2" : "text-yellow-400 mr-2"}>
                {String.fromCharCode(65 + idx)}.
              </span>
              {opt}
            </button>
          );
        })}
      </div>
    </main>
  );
}
