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

  // Poll total joined players & live locked-in answers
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

  // 1. ENTRANCE WELCOME SCREEN (when guests scan the QR at the door)
  if (!game || game.status === "welcome") {
    return (
      <main className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center bg-neutral-950 text-white p-10 text-center">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-yellow-400/15 blur-3xl animate-pulse" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-yellow-400/10 blur-3xl animate-pulse" />

        <div className="relative z-10 max-w-4xl space-y-6">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-neutral-900 border border-yellow-400/40 text-yellow-400 text-sm font-bold uppercase tracking-[0.25em]">
            Undergraduates&apos; Association of Puttalam
          </div>

          <h1 className="text-6xl md:text-7xl font-black tracking-tight">
            Welcome, <span className="text-yellow-400">New Entrants!</span>
          </h1>

          <p className="text-2xl text-neutral-300 max-w-2xl mx-auto leading-relaxed">
            Scan the QR code to check in and stay tuned until the end—exciting quizzes and prizes await the winners!
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <div className="px-7 py-3 rounded-full bg-neutral-900 border border-neutral-700 text-xl font-semibold">
              <span className="text-yellow-400 font-bold">{playerCount}</span> participants joined
            </div>
          </div>
        </div>
      </main>
    );
  }

  // 2. QUIZ TIME HOLDING SCREEN (after admin clicks "Quiz Time")
  if (game.status === "lobby") {
    return (
      <main className="relative min-h-screen overflow-hidden flex flex-col items-center justify-center bg-neutral-950 text-white p-10 text-center">
        <div className="w-24 h-24 rounded-full border-4 border-neutral-800 border-t-yellow-400 animate-spin mb-8" />

        <p className="text-yellow-400 uppercase tracking-[0.3em] text-base font-bold mb-3">
          Round {game.round}
        </p>
        <h1 className="text-6xl font-black tracking-tight mb-4">
          It&apos;s <span className="text-yellow-400">Quiz Time!</span>
        </h1>
        <p className="text-2xl text-neutral-300 mb-8 max-w-xl">
          Eyes on the screen and await instructions from the host.
        </p>
        <div className="px-7 py-3 rounded-full bg-neutral-900 border border-neutral-800 text-xl font-semibold">
          <span className="text-yellow-400 font-bold">{playerCount}</span> ready to play
        </div>
      </main>
    );
  }

  // 3. LEADERBOARD / FINAL PODIUM
  if (game.status === "leaderboard" || game.current_question_index === 999) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-neutral-950 text-white p-10">
        <p className="text-yellow-400 uppercase tracking-[0.25em] text-sm font-bold mb-2">
          UGAP Felicitation Quiz
        </p>
        <h1 className="text-5xl font-black mb-10">
          {game.current_question_index === 999
            ? `Round ${game.round} Final Leaderboard`
            : `Round ${game.round} Live Leaderboard`}
        </h1>
        <ol className="w-full max-w-2xl space-y-3">
          {leaders.map((row, i) => (
            <li
              key={row.id}
              className={`flex items-center justify-between px-7 py-4 rounded-2xl text-2xl border ${
                i === 0
                  ? "bg-yellow-400 text-neutral-950 border-yellow-300 font-bold"
                  : "bg-neutral-900 text-white border-neutral-800"
              }`}
            >
              <span className="flex items-center gap-4">
                <strong className={i === 0 ? "text-neutral-950" : "text-yellow-400"}>
                  #{i + 1}
                </strong>
                {row.display_name}
              </span>
              <span className="font-mono font-bold">{row.round_score}</span>
            </li>
          ))}
        </ol>
      </main>
    );
  }

  // 4. ACTIVE QUESTION & LOCKED STATE
  const pct = playerCount > 0 ? Math.min(100, Math.round((answerCount / playerCount) * 100)) : 0;

  return (
    <main className="min-h-screen flex flex-col justify-between bg-neutral-950 text-white p-12">
      <div className="flex items-center justify-between text-2xl">
        <span className="text-neutral-400 font-semibold">
          <span className="text-yellow-400">UGAP</span> · Round {game.round} · Q{game.current_question_index + 1}
        </span>
        <span className="px-6 py-2 rounded-full bg-neutral-900 border border-neutral-700 text-white font-semibold">
          <span className="text-yellow-400">{answerCount}</span>
          {playerCount > 0 ? ` / ${playerCount}` : ""} locked in
        </span>
      </div>

      <h1 className="text-5xl font-black leading-tight my-8">{question?.prompt}</h1>

      <div className="grid grid-cols-2 gap-6 mb-8">
        {question?.options.map((opt, idx) => {
          const isCorrect = game.status === "locked" && idx === question.correct_index;
          return (
            <div
              key={idx}
              className={`p-8 rounded-3xl text-3xl font-bold border transition-all ${
                isCorrect
                  ? "bg-yellow-400 text-neutral-950 border-yellow-200 scale-[1.01]"
                  : "bg-neutral-900 text-white border-neutral-800"
              }`}
            >
              <span className={isCorrect ? "text-neutral-950 mr-3" : "text-yellow-400 mr-3"}>
                {String.fromCharCode(65 + idx)}.
              </span>
              {opt}
            </div>
          );
        })}
      </div>

      <div className="w-full space-y-2">
        <div className="flex justify-between text-lg text-neutral-400">
          <span>{game.status === "locked" ? "Answers locked!" : "Waiting for answers..."}</span>
          <span className="text-yellow-400 font-bold">{pct}%</span>
        </div>
        <div className="w-full h-4 rounded-full bg-neutral-900 overflow-hidden border border-neutral-800">
          <div
            className="h-full bg-yellow-400 transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </main>
  );
}
