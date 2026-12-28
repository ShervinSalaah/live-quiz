"use client";

import { useEffect, useState } from "react";
import { supabase, Question } from "@/lib/supabase";
import { useGameState } from "@/hooks/useGameState";

interface LeaderRow {
  id: string;
  display_name: string;
  round_score: number;
}

export default function ProjectorScreen() {
  const game = useGameState();
  const [question, setQuestion] = useState<Question | null>(null);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [answerCount, setAnswerCount] = useState(0);
  const [playerCount, setPlayerCount] = useState(0);

  // Load current question
  useEffect(() => {
    setAnswerCount(0);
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

  // Poll total joined players in lobby & during active question
  useEffect(() => {
    const loadCounts = async () => {
      const { count: totalPlayers } = await supabase
        .from("players")
        .select("*", { count: "exact", head: true });
      setPlayerCount(totalPlayers ?? 0);

      if (question && game?.status === "question") {
        const { count: locked } = await supabase
          .from("answers")
          .select("*", { count: "exact", head: true })
          .eq("question_id", question.id);
        setAnswerCount(locked ?? 0);
      }
    };

    loadCounts();
    const timer = setInterval(loadCounts, 1500);
    return () => clearInterval(timer);
  }, [question?.id, game?.status]);

  // Fetch Top 10 for the CURRENT round only
  useEffect(() => {
    if (!game) return;
    if (game.status !== "leaderboard" && game.current_question_index !== 999) return;

    supabase
      .rpc("get_round_leaderboard", { p_round: game.round })
      .then(({ data }) => setLeaders((data as LeaderRow[]) ?? []));
  }, [game?.round, game?.status, game?.current_question_index]);

  if (!game || game.status === "lobby") {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-10 text-center">
        <p className="text-sky-400 uppercase tracking-widest text-sm mb-3">
          Round {game?.round ?? 1}
        </p>
        <h1 className="text-5xl font-bold mb-4">Scan the QR Code to Join</h1>
        <p className="text-2xl text-slate-300 mb-8">Backup link: your-domain.vercel.app</p>
        <div className="px-6 py-3 rounded-full bg-slate-900 border border-slate-800 text-2xl font-semibold">
          <span className="text-emerald-400">{playerCount}</span> participants joined
        </div>
      </main>
    );
  }

  if (game.status === "leaderboard" || game.current_question_index === 999) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-white p-10">
        <h1 className="text-4xl font-bold mb-8">
          {game.current_question_index === 999
            ? `Round ${game.round} Final Leaderboard`
            : `Round ${game.round} Live Leaderboard`}
        </h1>
        <ol className="w-full max-w-2xl space-y-3">
          {leaders.map((row, i) => (
            <li
              key={row.id}
              className="flex items-center justify-between px-6 py-4 rounded-2xl bg-slate-900 border border-slate-800 text-2xl"
            >
              <span>
                <strong className="text-sky-400 mr-4">#{i + 1}</strong>
                {row.display_name}
              </span>
              <span className="font-mono font-bold">{row.round_score}</span>
            </li>
          ))}
        </ol>
      </main>
    );
  }

  const pct = playerCount > 0 ? Math.min(100, Math.round((answerCount / playerCount) * 100)) : 0;

  return (
    <main className="min-h-screen flex flex-col justify-between bg-slate-950 text-white p-12">
      <div className="flex items-center justify-between text-2xl text-slate-400">
        <span>
          Round {game.round} · Question {game.current_question_index + 1}
        </span>
        <span className="px-5 py-2 rounded-full bg-slate-900 border border-slate-700 text-white font-semibold">
          <span className="text-sky-400">{answerCount}</span>
          {playerCount > 0 ? ` / ${playerCount}` : ""} locked in
        </span>
      </div>

      <h1 className="text-5xl font-bold leading-tight my-8">{question?.prompt}</h1>

      <div className="grid grid-cols-2 gap-6 mb-8">
        {question?.options.map((opt, idx) => {
          const isCorrect = game.status === "locked" && idx === question.correct_index;
          return (
            <div
              key={idx}
              className={`p-8 rounded-3xl text-3xl font-semibold border transition-colors ${
                isCorrect
                  ? "bg-emerald-600 border-emerald-300"
                  : "bg-slate-900 border-slate-800"
              }`}
            >
              {String.fromCharCode(65 + idx)}. {opt}
            </div>
          );
        })}
      </div>

      {/* Live progress bar showing how many participants have locked in */}
      <div className="w-full space-y-2">
        <div className="flex justify-between text-lg text-slate-400">
          <span>{game.status === "locked" ? "Answers locked!" : "Waiting for answers..."}</span>
          <span>{pct}%</span>
        </div>
        <div className="w-full h-4 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full bg-sky-500 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </main>
  );
}
