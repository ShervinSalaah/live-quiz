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
  const [logoMissing, setLogoMissing] = useState(false);

  const [question, setQuestion] = useState<Question | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [result, setResult] = useState<{ is_correct: boolean; points_awarded: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);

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

  // 1. Mobile-first Name Entry
  if (!playerId) {
    return (
      <main className="min-h-[100dvh] flex flex-col justify-center px-5 py-8 bg-neutral-950 text-white">
        <form
          onSubmit={joinGame}
          className="w-full max-w-md mx-auto space-y-5 rounded-[2rem] bg-neutral-900/95 border border-yellow-400/35 p-6 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            {!logoMissing ? (
              <img
                src="/ugap-logo.png"
                alt="UGAP"
                onError={() => setLogoMissing(true)}
                className="h-12 w-12 rounded-2xl object-contain bg-neutral-950 border border-yellow-400/40 p-1.5"
              />
            ) : (
              <div className="h-12 w-12 rounded-2xl bg-yellow-400 text-neutral-950 font-black flex items-center justify-center text-sm">
                UGAP
              </div>
            )}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-yellow-400">
                UGAP · Puttalam
              </p>
              <h1 className="text-xl font-black leading-tight">Join the Quiz</h1>
            </div>
          </div>

          <p className="text-sm text-neutral-300">
            Enter your name to check in for the New University Entrants Felicitation Ceremony.
          </p>

          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name (or school + name)"
            maxLength={40}
            className="w-full rounded-2xl px-4 py-3.5 text-neutral-950 bg-white text-base font-medium outline-none focus:ring-2 focus:ring-yellow-400"
          />

          <button
            disabled={joining}
            className="w-full rounded-2xl py-4 text-base font-black bg-yellow-400 text-neutral-950 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {joining ? "Checking in..." : "Check In & Join"}
          </button>

          {joinError && <p className="text-sm text-rose-400 text-center">{joinError}</p>}
        </form>
      </main>
    );
  }

  // 2. Animated, Mobile-First UGAP Welcome Screen
  if (!game || game.status === "welcome") {
    return (
      <main
        className="relative min-h-[100dvh] overflow-hidden flex flex-col justify-between px-5 py-7 bg-neutral-950 text-white"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 18%, rgba(250, 204, 21, 0.16), transparent 55%), linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 44px 44px, 44px 44px",
        }}
      >
        <style>{`
          @keyframes ugapFloat {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(-8px); }
          }
          @keyframes ugapRise {
            0% { opacity: 0; transform: translateY(16px); }
            100% { opacity: 1; transform: translateY(0); }
          }
          @keyframes ugapAura {
            0%, 100% { transform: scale(1); opacity: 0.45; }
            50% { transform: scale(1.18); opacity: 0.8; }
          }
          @keyframes ugapSweep {
            0% { transform: translateX(-120%); }
            60%, 100% { transform: translateX(220%); }
          }
          .ugap-float { animation: ugapFloat 3.6s ease-in-out infinite; }
          .ugap-rise-1 { animation: ugapRise 0.65s ease-out both; }
          .ugap-rise-2 { animation: ugapRise 0.85s ease-out both; }
          .ugap-rise-3 { animation: ugapRise 1.05s ease-out both; }
          .ugap-aura { animation: ugapAura 4.5s ease-in-out infinite; }
          .ugap-sweep::after {
            content: "";
            position: absolute;
            inset: 0;
            width: 45%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent);
            animation: ugapSweep 3.2s ease-in-out infinite;
          }
        `}</style>

        {/* Ambient glow orbs */}
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-yellow-400/20 blur-3xl ugap-aura" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 w-64 h-64 rounded-full bg-neutral-500/20 blur-3xl ugap-aura" />

        {/* Top bar */}
        <header className="relative z-10 flex items-center justify-between gap-3 ugap-rise-1">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-900/90 border border-yellow-400/35 text-[11px] font-bold uppercase tracking-[0.18em] text-yellow-400">
            <span className="h-2 w-2 rounded-full bg-yellow-400 animate-ping" />
            Checked In
          </div>
          <span className="text-xs font-semibold text-neutral-400">Puttalam Education Zone</span>
        </header>

        {/* Centerpiece */}
        <section className="relative z-10 my-auto flex flex-col items-center text-center max-w-md mx-auto w-full space-y-6">
          {/* Floating UGAP emblem */}
          <div className="ugap-float relative">
            <div className="absolute -inset-2 rounded-[2rem] bg-yellow-400/25 blur-xl" />
            <div className="relative w-28 h-28 rounded-[1.85rem] bg-neutral-900 border-2 border-yellow-400/70 p-3 flex items-center justify-center shadow-2xl">
              {!logoMissing ? (
                <img
                  src="/ugap-logo.png"
                  alt="UGAP Logo"
                  onError={() => setLogoMissing(true)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-yellow-400 font-black text-xl">UGAP</span>
              )}
            </div>
          </div>

          {/* Headline */}
          <div className="space-y-2.5 ugap-rise-2">
            <div className="relative overflow-hidden inline-block px-4 py-1.5 rounded-full bg-yellow-400 text-neutral-950 text-xs font-black uppercase tracking-[0.2em] ugap-sweep">
              New University Entrants
            </div>
            <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-[1.05]">
              Welcome to <span className="text-yellow-400">UGAP</span>
            </h1>
            <p className="text-sm font-semibold text-neutral-300">
              Undergraduates&apos; Association – Puttalam
            </p>
          </div>

          {/* Announcement card */}
          <div className="w-full rounded-3xl bg-neutral-900/90 border border-neutral-800 p-5 text-left space-y-3 ugap-rise-3 shadow-xl">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-1.5 rounded-full bg-yellow-400 shrink-0" />
              <p className="text-xs font-black uppercase tracking-[0.18em] text-yellow-400">
                Felicitation Ceremony Notice
              </p>
            </div>
            <p className="text-base text-neutral-100 leading-relaxed">
              Congratulations on your university selection! Stay tuned until the end! Interactive quiz rounds and exciting prizes await our winners.
            </p>
          </div>
        </section>

        {/* Bottom mobile cue */}
        <footer className="relative z-10 text-center space-y-1 ugap-rise-3">
          <p className="text-xs font-semibold text-neutral-300">
            Keep this screen open · Host will start <span className="text-yellow-400">Quiz Time</span>
          </p>
        </footer>
      </main>
    );
  }

  // 3. Quiz Time holding state
  if (game.status === "lobby" || game.current_question_index < 0) {
    return (
      <main className="min-h-[100dvh] flex flex-col items-center justify-center px-6 bg-neutral-950 text-white text-center space-y-5">
        <div className="w-16 h-16 rounded-full border-4 border-neutral-800 border-t-yellow-400 animate-spin" />
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-neutral-400">
          UGAP Felicitation Quiz
        </p>
        <h2 className="text-4xl font-black text-yellow-400">Quiz Time!</h2>
        <p className="text-base text-neutral-300 max-w-xs leading-relaxed">
          Eyes on the main screen and wait for the host&apos;s instructions.
        </p>
      </main>
    );
  }

  // 4. Round finished / podium
  if (game.current_question_index === 999) {
    return (
      <main className="min-h-[100dvh] flex flex-col items-center justify-center px-6 bg-neutral-950 text-white text-center space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-yellow-400">
          UGAP Felicitation Quiz
        </p>
        <p className="text-2xl font-black">
          Round complete! Check the <span className="text-yellow-400">main screen</span>.
        </p>
      </main>
    );
  }

  // 5. Locked or leaderboard feedback
  if (game.status === "leaderboard" || game.status === "locked") {
    return (
      <main className="min-h-[100dvh] flex flex-col items-center justify-center px-6 bg-neutral-950 text-white text-center gap-3">
        {result ? (
          <>
            <p className="text-4xl font-black text-yellow-400">
              {result.is_correct ? `Correct! +${result.points_awarded}` : "Not quite!"}
            </p>
            <p className="text-neutral-300">Look at the projector for the leaderboard.</p>
          </>
        ) : (
          <p className="text-xl font-semibold">Answers locked. Check the projector!</p>
        )}
      </main>
    );
  }

  // 6. Active question options
  return (
    <main className="min-h-[100dvh] flex flex-col justify-between px-4 py-5 bg-neutral-950 text-white">
      <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.18em] text-neutral-400">
        <span className="text-yellow-400">UGAP Quiz</span>
        <span>Question {game.current_question_index + 1}</span>
      </div>

      <h2 className="text-xl sm:text-2xl font-black leading-snug my-5">
        {question?.prompt ?? "Loading..."}
      </h2>

      <div className="grid grid-cols-1 gap-3 pb-2">
        {question?.options.map((opt, idx) => {
          const isPicked = picked === idx;
          return (
            <button
              key={idx}
              disabled={picked !== null || submitting}
              onClick={() => handleSelect(idx)}
              className={`p-4 sm:p-5 rounded-2xl text-left text-base sm:text-lg font-bold border transition-all active:scale-[0.99] ${
                isPicked
                  ? "bg-yellow-400 text-neutral-950 border-yellow-200"
                  : "bg-neutral-900 text-white border-neutral-800"
              }`}
            >
              <span className={isPicked ? "text-neutral-950 mr-2.5" : "text-yellow-400 mr-2.5"}>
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
