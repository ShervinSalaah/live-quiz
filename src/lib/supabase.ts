import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type GameStatus = "welcome" | "lobby" | "question" | "locked" | "leaderboard";

export interface GameState {
  id: number;
  round: number;
  current_question_index: number;
  status: GameStatus;
  question_started_at: string | null;
}

export interface Question {
  id: string;
  round: number;
  order_index: number;
  prompt: string;
  options: string[];
  correct_index: number;
}
