import { useEffect, useRef, useState } from 'react';
import { getApiBaseUrl, getStoredToken } from '../services/api';
import type { UrgentFarmAlert } from '../services/notifications';

export type LiveSocketStatus = 'disconnected' | 'connecting' | 'connected';

interface Options {
  enabled: boolean;
  onAlert: (alert: UrgentFarmAlert) => void;
}

export function useLiveNotifications({ enabled, onAlert }: Options) {
  const [status, setStatus] = useState<LiveSocketStatus>('disconnected');
  const onAlertRef = useRef(onAlert);
  onAlertRef.current = onAlert;

  useEffect(() => {
    if (!enabled) {
      setStatus('disconnected');
      return;
    }

    const token = getStoredToken();
    if (!token) {
      setStatus('disconnected');
      return;
    }

    let cancelled = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: number | null = null;
    let heartbeatTimer: number | null = null;
    let attempt = 0;

    const buildWsUrl = () => {
      const base = getApiBaseUrl();
      const wsBase = base.replace(/^http/i, 'ws').replace(/\/$/, '');
      return `${wsBase}/api/v1/ws/notifications?token=${encodeURIComponent(token)}`;
    };

    const cleanupTimers = () => {
      if (reconnectTimer !== null) {
        window.clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (heartbeatTimer !== null) {
        window.clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
    };

    const connect = () => {
      if (cancelled) return;
      setStatus('connecting');
      try {
        ws = new WebSocket(buildWsUrl());
      } catch {
        setStatus('disconnected');
        return;
      }

      ws.onopen = () => {
        if (cancelled) return;
        attempt = 0;
        setStatus('connected');
        heartbeatTimer = window.setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('ping');
          }
        }, 25000);
      };

      ws.onmessage = (event) => {
        if (cancelled) return;
        try {
          const parsed = JSON.parse(event.data);
          if (parsed?.type === 'urgent_alert' && parsed?.alert?.id) {
            onAlertRef.current(parsed.alert as UrgentFarmAlert);
          }
        } catch {
          // ignore malformed frames
        }
      };

      ws.onerror = () => {
        // handled via onclose reconnect
      };

      ws.onclose = () => {
        cleanupTimers();
        if (cancelled) return;
        setStatus('disconnected');
        attempt += 1;
        const delayMs = Math.min(30000, 1500 * 2 ** Math.min(attempt - 1, 4));
        reconnectTimer = window.setTimeout(connect, delayMs);
      };
    };

    connect();

    return () => {
      cancelled = true;
      cleanupTimers();
      if (ws) {
        ws.onclose = null;
        ws.close();
      }
      setStatus('disconnected');
    };
  }, [enabled]);

  return { socketStatus: status };
}
