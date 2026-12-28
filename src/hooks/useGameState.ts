"use client";

import { useEffect, useState } from "react";
import { supabase, GameState } from "@/lib/supabase";

export function useGameState() {
  const [state, setState] = useState<GameState | null>(null);

  useEffect(() => {
    let active = true;

    supabase
      .from("game_state")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (active && data) setState(data as GameState);
      });

    const channel = supabase
      .channel("game-state-live")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "game_state", filter: "id=eq.1" },
        (payload) => {
          if (active) setState(payload.new as GameState);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return state;
}
