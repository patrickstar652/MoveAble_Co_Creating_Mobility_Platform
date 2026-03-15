import { useEffect, useRef, useCallback } from "react";

/**
 * Connects to the rides WebSocket and calls `callback` whenever the
 * server broadcasts a "rides_updated" message.
 *
 * - Automatic reconnection with exponential backoff (1s → 30s max)
 * - 300ms debounce for rapid successive updates
 * - Cleans up on unmount
 */
export function useRidesWebSocket(callback, options = {}) {
  const { url = "ws://localhost:8000/ws/rides/" } = options;

  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectDelayRef = useRef(1000);
  const debounceTimerRef = useRef(null);
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("[WS] Connected to rides updates");
      reconnectDelayRef.current = 1000;
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "rides_updated") {
          if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
          }
          debounceTimerRef.current = setTimeout(() => {
            callbackRef.current();
          }, 300);
        }
      } catch (err) {
        console.warn("[WS] Failed to parse message:", err);
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
      reconnectTimeoutRef.current = setTimeout(() => {
        reconnectDelayRef.current = Math.min(
          reconnectDelayRef.current * 2,
          30000,
        );
        connect();
      }, reconnectDelayRef.current);
    };

    ws.onerror = (error) => {
      console.warn("[WS] WebSocket error:", error);
    };
  }, [url]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);
}
