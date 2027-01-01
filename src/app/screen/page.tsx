"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { supabase, Question } from "@/lib/supabase";
import { useGameState } from "@/hooks/useGameState";

interface LeaderRow {
  id: string;
  display_name: string;
  round_score: number;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  alpha: number;
}

function FullscreenButton({
  isFullscreen,
  onToggle,
}: {
  isFullscreen: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isFullscreen}
      title={isFullscreen ? "Exit full screen (Esc)" : "Enter full screen"}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-900 hover:bg-neutral-800 border border-yellow-400/60 text-sm font-bold text-yellow-400 transition-colors cursor-pointer whitespace-nowrap"
    >
      <span aria-hidden="true">{isFullscreen ? "⤢" : "⛶"}</span>
      <span>{isFullscreen ? "Exit Full Screen" : "Full Screen"}</span>
    </button>
  );
}

function PodiumCelebrationCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    const pieces: ConfettiPiece[] = [];
    const palette = ["#FACC15", "#FEF08A", "#FFFFFF", "#F59E0B", "#EAB308"];

    function resize() {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function spawnBurst(originX?: number, originY?: number) {
      if (!canvas) return;
      const x = originX ?? canvas.width * (0.15 + Math.random() * 0.7);
      const y = originY ?? canvas.height * (0.12 + Math.random() * 0.25);

      for (let i = 0; i < 48; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 6;
        pieces.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.2,
          size: 5 + Math.random() * 7,
          color: palette[Math.floor(Math.random() * palette.length)],
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          alpha: 1,
        });
      }
    }

    resize();
    window.addEventListener("resize", resize);

    spawnBurst(window.innerWidth * 0.25, window.innerHeight * 0.22);
    spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.16);
    spawnBurst(window.innerWidth * 0.75, window.innerHeight * 0.22);

    const interval = window.setInterval(() => {
      spawnBurst();
    }, 1100);

    function render() {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.11;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        p.alpha -= 0.0055;

        if (p.alpha <= 0 || p.y > canvas.height + 40) {
          pieces.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
        ctx.restore();
      }

      animId = window.requestAnimationFrame(render);
    }

    animId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", resize);
      window.clearInterval(interval);
      window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
}

function BrandHeader() {
  const [logoMissing, setLogoMissing] = useState(false);

  return (
    <div className="flex items-center gap-4">
      {!logoMissing ? (
        <img
          src="/ugap-logo.png"
          alt="UGAP Logo"
          onError={() => setLogoMissing(true)}
          className="h-14 w-14 rounded-2xl object-contain bg-white border border-yellow-400/50 p-1.5"
        />
      ) : (
        <div className="h-14 w-14 rounded-2xl bg-yellow-400 text-neutral-950 font-black flex items-center justify-center text-lg">
          UGAP
        </div>
      )}
      <div className="text-left">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-yellow-400">
          Undergraduates&apos; Association of Puttalam
        </p>
        <p className="text-lg font-bold text-neutral-100">Felicitation Quiz</p>
      </div>
    </div>
  );
}

function QrJoinCard({ fullUrl, displayUrl }: { fullUrl: string; displayUrl: string }) {
  const [logoMissing, setLogoMissing] = useState(false);

  return (
    <div className="flex flex-col items-center gap-5 rounded-[2rem] bg-neutral-900/90 border border-yellow-400/40 p-7 md:p-8 shadow-2xl w-full max-w-[460px]">
      <p className="text-sm font-bold uppercase tracking-[0.28em] text-yellow-400">
        Scan to Join
      </p>

      <div className="relative flex items-center justify-center p-4 rounded-3xl bg-neutral-950 border border-yellow-400/35 shadow-[0_0_50px_rgba(250,204,21,0.12)]">
        <QRCodeSVG
          value={fullUrl}
          size={320}
          bgColor="#0A0A0A"
          fgColor="#FACC15"
          level="H"
          includeMargin={false}
          className="w-64 h-64 sm:w-72 sm:h-72 md:w-80 md:h-80"
        />

        <div className="absolute flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full bg-white p-2 shadow-lg ring-4 ring-neutral-950">
          {!logoMissing ? (
            <img
              src="/ugap-logo.png"
              alt="UGAP"
              onError={() => setLogoMissing(true)}
              className="w-full h-full object-contain"
            />
          ) : (
            <span className="text-neutral-950 font-black text-sm">UGAP</span>
          )}
        </div>
      </div>

      <div className="w-full text-center space-y-2">
        <p className="text-lg md:text-xl font-bold text-white bg-neutral-950 border border-yellow-400/30 rounded-full px-5 py-2.5 whitespace-nowrap overflow-hidden text-ellipsis select-all">
          {displayUrl}
        </p>
        <p className="text-xs text-neutral-400">Or open browser and type link</p>
      </div>
    </div>
  );
}

export default function ProjectorScreen() {
  const game = useGameState();
  const [question, setQuestion] = useState<Question | null>(null);
  const [leaders, setLeaders] = useState<LeaderRow[]>([]);
  const [answerCount, setAnswerCount] = useState(0);
  const [playerCount, setPlayerCount] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullUrl, setFullUrl] = useState(
    process.env.NEXT_PUBLIC_QUIZ_URL || "https://live-quiz-dun.vercel.app"
  );

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_QUIZ_URL) {
      setFullUrl(process.env.NEXT_PUBLIC_QUIZ_URL);
    } else if (typeof window !== "undefined") {
      setFullUrl(window.location.origin);
    }
  }, []);

  useEffect(() => {
    const syncFullscreen = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    syncFullscreen();
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error("Fullscreen toggle failed:", err);
    }
  }

  const displayUrl = fullUrl.replace(/^https?:\/\//, "").replace(/\/$/, "");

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

  useEffect(() => {
    setLeaders([]);
  }, [game?.round]);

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

  useEffect(() => {
    if (!game) return;
    if (game.status !== "leaderboard" && game.current_question_index !== 999) return;

    supabase
      .rpc("get_round_leaderboard", { p_round: game.round })
      .then(({ data, error }) => {
        if (error) {
          console.error("Leaderboard error:", error);
          setLeaders([]);
          return;
        }
        setLeaders((data as LeaderRow[]) ?? []);
      });
  }, [game?.round, game?.status, game?.current_question_index]);

  // 1. ENTRANCE WELCOME SCREEN
  if (!game || game.status === "welcome") {
    return (
      <main
        className="relative min-h-screen overflow-hidden flex flex-col justify-between bg-neutral-950 text-white p-8 md:p-12"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      >
        <div className="pointer-events-none absolute -top-40 -left-40 w-[34rem] h-[34rem] rounded-full bg-yellow-400/12 blur-3xl animate-pulse" />
        <div className="pointer-events-none absolute -bottom-40 -right-20 w-[32rem] h-[32rem] rounded-full bg-yellow-400/8 blur-3xl animate-pulse" />

        <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <BrandHeader />
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-neutral-900 border border-neutral-700 text-lg font-bold">
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-400 animate-pulse" />
              <span>{playerCount} joined</span>
            </div>
            <FullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
          </div>
        </header>

        <section className="relative z-10 my-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-6">
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-block px-5 py-2 rounded-full bg-yellow-400 text-neutral-950 text-xs md:text-sm font-black uppercase tracking-[0.18em]">
              New University Entrants
            </div>

            <h1 className="text-6xl md:text-7xl xl:text-8xl font-black tracking-tight leading-[1.02]">
              Welcome to <span className="text-yellow-400 block">UGAP!</span>
            </h1>

            <div className="flex items-start gap-4 max-w-xl pt-1">
              <div className="w-1.5 self-stretch rounded-full bg-yellow-400 shrink-0" />
              <p className="text-xl md:text-2xl text-neutral-300 leading-relaxed">
                Scan the QR code to check in and join the quiz! Exciting rounds and prizes await our winners.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6 flex justify-center lg:justify-end">
            <QrJoinCard fullUrl={fullUrl} displayUrl={displayUrl} />
          </div>
        </section>
      </main>
    );
  }

  // 2. QUIZ TIME HOLDING SCREEN
  if (game.status === "lobby") {
    return (
      <main className="min-h-screen flex flex-col justify-between bg-neutral-950 text-white p-8 md:p-12">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <BrandHeader />
          <div className="flex items-center gap-3">
            <span className="px-4 py-1.5 rounded-full bg-neutral-900 border border-neutral-700 text-sm font-mono text-neutral-300 whitespace-nowrap">
              {displayUrl}
            </span>
            <FullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
          </div>
        </header>

        <section className="my-auto flex flex-col items-center text-center space-y-6">
          <div className="w-24 h-24 rounded-full border-4 border-neutral-800 border-t-yellow-400 animate-spin" />
          <h1 className="text-6xl font-black tracking-tight">
            Round <span className="text-yellow-400">{game.round}</span> · Quiz Time!
          </h1>
          <p className="text-2xl text-neutral-300 max-w-xl">
            Eyes on the screen and await instructions from the host.
          </p>
          <div className="px-7 py-3 rounded-full bg-neutral-900 border border-neutral-700 text-xl font-bold">
            <span className="text-yellow-400">{playerCount}</span> participants ready
          </div>
        </section>

        <footer className="text-center text-sm text-neutral-500">
          Keep your phone unlocked and wait for the next question
        </footer>
      </main>
    );
  }

  // 3. PODIUM (ROUND 1 & ROUND 2) OR LIVE LEADERBOARD
  if (game.status === "leaderboard" || game.current_question_index === 999) {
    const isPodium = game.current_question_index === 999;
    const first = leaders[0];
    const second = leaders[1];
    const third = leaders[2];
    const rest = leaders.slice(3, 10);

    return (
      <main
        key={`board-${game.round}-${isPodium ? "podium" : "live"}`}
        className="relative min-h-screen overflow-hidden flex flex-col justify-between bg-neutral-950 text-white p-8 md:p-12"
      >
        <style>{`
          @keyframes podiumRise {
            0% { opacity: 0; transform: translateY(48px) scale(0.95); }
            100% { opacity: 1; transform: translateY(0) scale(1); }
          }
          @keyframes crownFloat {
            0%, 100% { transform: translateY(0px) scale(1); }
            50% { transform: translateY(-7px) scale(1.06); }
          }
          .podium-1 { animation: podiumRise 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.18s both; }
          .podium-2 { animation: podiumRise 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.05s both; }
          .podium-3 { animation: podiumRise 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.32s both; }
          .crown-float { animation: crownFloat 2.4s ease-in-out infinite; }
        `}</style>

        {isPodium && <PodiumCelebrationCanvas />}

        {isPodium && (
          <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[42rem] h-[28rem] rounded-full bg-yellow-400/20 blur-3xl animate-pulse" />
        )}

        <header className="relative z-30 flex flex-wrap items-center justify-between gap-4">
          <BrandHeader />
          <div className="flex items-center gap-3">
            <span className="px-4 py-1.5 rounded-full bg-neutral-900 border border-neutral-700 text-sm font-mono text-neutral-300 whitespace-nowrap">
              {displayUrl}
            </span>
            <FullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
          </div>
        </header>

        <section className="relative z-30 my-auto w-full max-w-5xl mx-auto py-6 space-y-10">
          <div className="text-center space-y-2">
            {isPodium && (
              <p className="inline-block px-4 py-1 rounded-full bg-yellow-400 text-neutral-950 text-xs md:text-sm font-black uppercase tracking-[0.22em]">
                Champions Celebrated
              </p>
            )}
            <h1 className="text-4xl md:text-6xl font-black tracking-tight">
              Round <span className="text-yellow-400">{game.round}</span>{" "}
              {isPodium ? "Final Podium" : "Live Leaderboard"}
            </h1>
          </div>

          {isPodium ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-end pt-6">
                {/* 2nd Place */}
                <div className="podium-2 order-2 md:order-1 flex flex-col items-center justify-end rounded-t-[2rem] rounded-b-2xl bg-neutral-900 border-2 border-neutral-600 p-6 min-h-[230px] md:min-h-[260px] text-center shadow-xl">
                  <span className="text-xs font-black uppercase tracking-[0.22em] text-neutral-300 mb-2">
                    2nd Place
                  </span>
                  <p className="text-2xl md:text-3xl font-black text-white line-clamp-2">
                    {second?.display_name ?? "—"}
                  </p>
                  <p className="text-2xl font-mono font-bold text-yellow-300 mt-2">
                    {second ? `${second.round_score} pts` : ""}
                  </p>
                  <div className="w-full mt-5 py-2.5 rounded-xl bg-neutral-800 text-neutral-200 font-black text-xl">
                    #2
                  </div>
                </div>

                {/* 1st Place */}
                <div className="podium-1 order-1 md:order-2 flex flex-col items-center justify-end rounded-t-[2.25rem] rounded-b-2xl bg-yellow-400 text-neutral-950 border-2 border-yellow-200 p-7 min-h-[290px] md:min-h-[340px] text-center shadow-[0_0_70px_rgba(250,204,21,0.35)]">
                  <div className="crown-float text-4xl mb-1" aria-hidden="true">
                    🏆
                  </div>
                  <span className="text-xs font-black uppercase tracking-[0.25em] text-neutral-900 mb-2">
                    Round {game.round} Champion
                  </span>
                  <p className="text-3xl md:text-4xl font-black line-clamp-2">
                    {first?.display_name ?? "—"}
                  </p>
                  <p className="text-3xl font-mono font-black mt-2">
                    {first ? `${first.round_score} pts` : ""}
                  </p>
                  <div className="w-full mt-6 py-3 rounded-xl bg-neutral-950 text-yellow-400 font-black text-2xl">
                    #1
                  </div>
                </div>

                {/* 3rd Place */}
                <div className="podium-3 order-3 flex flex-col items-center justify-end rounded-t-[2rem] rounded-b-2xl bg-neutral-900 border-2 border-amber-700/70 p-6 min-h-[200px] md:min-h-[225px] text-center shadow-xl">
                  <span className="text-xs font-black uppercase tracking-[0.22em] text-amber-400 mb-2">
                    3rd Place
                  </span>
                  <p className="text-2xl md:text-3xl font-black text-white line-clamp-2">
                    {third?.display_name ?? "—"}
                  </p>
                  <p className="text-2xl font-mono font-bold text-amber-300 mt-2">
                    {third ? `${third.round_score} pts` : ""}
                  </p>
                  <div className="w-full mt-5 py-2.5 rounded-xl bg-neutral-800 text-amber-300 font-black text-xl">
                    #3
                  </div>
                </div>
              </div>

              {rest.length > 0 && (
                <ol className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                  {rest.map((row, idx) => (
                    <li
                      key={row.id}
                      className="flex items-center justify-between px-5 py-3 rounded-2xl text-lg bg-neutral-900/90 border border-neutral-800"
                    >
                      <span className="flex items-center gap-3 truncate">
                        <strong className="text-yellow-400">#{idx + 4}</strong>
                        <span className="truncate">{row.display_name}</span>
                      </span>
                      <span className="font-mono font-bold text-neutral-200 ml-3">
                        {row.round_score}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          ) : (
            <ol className="max-w-3xl mx-auto space-y-3">
              {leaders.map((row, i) => (
                <li
                  key={row.id}
                  className={`flex items-center justify-between px-7 py-4 rounded-2xl text-2xl border ${
                    i === 0
                      ? "bg-yellow-400 text-neutral-950 border-yellow-300 font-black"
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
          )}
        </section>

        <footer className="relative z-30 text-center text-sm text-neutral-500">
          UGAP Felicitation Quiz
        </footer>
      </main>
    );
  }

  // 4. ACTIVE QUESTION & LOCKED STATE
  const pct = playerCount > 0 ? Math.min(100, Math.round((answerCount / playerCount) * 100)) : 0;

  return (
    <main className="min-h-screen flex flex-col justify-between bg-neutral-950 text-white p-8 md:p-12">
      <div className="flex flex-wrap items-center justify-between gap-4 text-xl md:text-2xl">
        <BrandHeader />
        <div className="flex items-center gap-3">
          <span className="hidden md:inline-block px-4 py-2 rounded-full bg-neutral-900 border border-neutral-800 text-sm font-mono text-neutral-400 whitespace-nowrap">
            {displayUrl}
          </span>
          <span className="px-6 py-2 rounded-full bg-neutral-900 border border-yellow-400/50 text-white font-bold">
            <span className="text-yellow-400">{answerCount}</span>
            {playerCount > 0 ? ` / ${playerCount}` : ""} locked in
          </span>
          <FullscreenButton isFullscreen={isFullscreen} onToggle={toggleFullscreen} />
        </div>
      </div>

      <h1 className="text-4xl md:text-5xl font-black leading-tight my-8">
        <span className="text-yellow-400 mr-3">Q{game.current_question_index + 1}.</span>
        {question?.prompt}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {question?.options.map((opt, idx) => {
          const isCorrect = game.status === "locked" && idx === question.correct_index;
          return (
            <div
              key={idx}
              className={`p-7 rounded-3xl text-2xl md:text-3xl font-bold border transition-all ${
                isCorrect
                  ? "bg-yellow-400 text-neutral-950 border-yellow-200"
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
