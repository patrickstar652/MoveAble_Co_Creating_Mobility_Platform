import { useEffect, useRef } from "react";
import {
  supabase,
  isSupabaseConfigured,
  warnMissingSupabaseConfig,
} from "../lib/supabaseClient";

let channelCounter = 0;

export function useRidesRealtime(callback, options = {}) {
  const {
    enabled = true,
    schema = "public",
    table = "rides",
    event = "*",
    debounceMs = 300,
  } = options;

  const callbackRef = useRef(callback);
  const debounceTimerRef = useRef(null);
  const channelNameRef = useRef(
    `rides-realtime-${table}-${channelCounter++}`,
  );

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    if (!isSupabaseConfigured || !supabase) {
      warnMissingSupabaseConfig();
      return undefined;
    }

    const channel = supabase
      .channel(channelNameRef.current)
      .on(
        "postgres_changes",
        {
          event,
          schema,
          table,
        },
        () => {
          if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
          }

          debounceTimerRef.current = setTimeout(() => {
            callbackRef.current?.();
          }, debounceMs);
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.warn("[Supabase] Failed to subscribe to rides realtime.");
        }
      });

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }

      supabase.removeChannel(channel);
    };
  }, [debounceMs, enabled, event, schema, table]);
}
