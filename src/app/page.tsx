"use client";

import { useEffect, useState } from "react";
import { supabase, Question } from "@/lib/supabase";
import { useGameState } from "@/hooks/useGameState";

const PLAYER_KEY = "zone_quiz_player_id";

export default function PlayerPage() {
  const game = useGameState();
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<{ is_correct: boolean; points_awarded: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(PLAYER_KEY);
    if (saved) setPlayerId(saved);
  }, []);

  // Reset per-question selection when question index changes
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
    const clean = name.trim();
    if (!clean) return;
    const { data, error } = await supabase
      .from("players")
      .insert({ display_name: clean })
      .select("id")
      .single();
    if (!error && data) {
      localStorage.setItem(PLAYER_KEY, data.id);
      setPlayerId(data.id);
    }
  }

  async function handleSelect(idx: number) {
    if (!playerId || !question || picked !== null || submitting || game?.status !== "question") return;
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

  if (!playerId) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-white">
        <form onSubmit={joinGame} className="w-full max-w-sm space-y-4">
          <h1 className="text-2xl font-bold">Felicitation Quiz</h1>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (or batch + name)"
            maxLength={40}
            className="w-full rounded-xl px-4 py-3 text-slate-900 bg-white"
          />
          <button className="w-full rounded-xl py-3 font-semibold bg-blue-600">
            Join Quiz
          </button>
        </form>
      </main>
    );
  }

  if (!game || game.status === "lobby" || game.current_question_index < 0) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-white text-center">
        <p className="text-xl">You&apos;re in. Watch the screen for Round {game?.round ?? 1}...</p>
      </main>
    );
  }

  if (game.current_question_index === 999) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-white text-center">
        <p className="text-2xl font-bold">Round {game.round} complete! Check the main screen.</p>
      </main>
    );
  }

  if (game.status === "leaderboard" || game.status === "locked") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950 text-white text-center gap-3">
        {result ? (
          <>
            <p className="text-3xl font-bold">
              {result.is_correct ? `Correct! +${result.points_awarded}` : "Not quite!"}
            </p>
            <p className="text-slate-400">Look at the projector for the leaderboard.</p>
          </>
        ) : (
          <p className="text-xl">Answers locked. Check the projector!</p>
        )}
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col justify-between p-4 bg-slate-950 text-white">
      <div className="text-sm text-slate-400">
        Round {game.round} · Q{game.current_question_index + 1}
      </div>
      <h2 className="text-xl font-semibold my-4">{question?.prompt ?? "Loading..."}</h2>
      <div className="grid grid-cols-1 gap-3">
        {question?.options.map((opt, idx) => {
          const isPicked = picked === idx;
          return (
            <button
              key={idx}
              disabled={picked !== null || submitting}
              onClick={() => handleSelect(idx)}
              className={`p-5 rounded-2xl text-left text-lg font-medium border ${
                isPicked ? "bg-blue-600 border-blue-400" : "bg-slate-900 border-slate-700"
              }`}
            >
              {String.fromCharCode(65 + idx)}. {opt}
            </button>
          );
        })}
      </div>
    </main>
  );
}
