import { useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { CalendarEvent } from '../types';

// Deterministic 31-bit id so the same event always cancels/reschedules
// the same native notification instead of piling up duplicates.
function hashEventId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return (Math.abs(hash) % 2147483647) || 1;
}

function getFireDate(event: CalendarEvent): Date | null {
  if (!event.startTime) return null;
  const fireDate = new Date(`${event.date}T${event.startTime}:00`);
  return Number.isNaN(fireDate.getTime()) ? null : fireDate;
}

function notificationBody(event: CalendarEvent): string {
  return event.description
    ? `${event.startTime} - ${event.description}`
    : `Saat ${event.startTime} için planlandı.`;
}

// Schedules a reminder (native OS notification on Android, browser
// Notification on web) that fires exactly at each event's start time.
export function useEventNotifications(events: CalendarEvent[]) {
  const webTimeouts = useRef<number[]>([]);
  const nativeIds = useRef<number[]>([]);

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      LocalNotifications.requestPermissions().catch(() => {});
    } else if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    }
  }, []);

  useEffect(() => {
    const now = Date.now();

    if (Capacitor.isNativePlatform()) {
      const notifications = events
        .map((event) => {
          const fireDate = getFireDate(event);
          if (!fireDate || fireDate.getTime() <= now) return null;
          return {
            id: hashEventId(event.id),
            title: event.title,
            body: notificationBody(event),
            schedule: { at: fireDate },
          };
        })
        .filter((n): n is { id: number; title: string; body: string; schedule: { at: Date } } => n !== null);

      const prevIds = nativeIds.current;
      (async () => {
        if (prevIds.length > 0) {
          await LocalNotifications.cancel({ notifications: prevIds.map((id) => ({ id })) }).catch(() => {});
        }
        if (notifications.length > 0) {
          await LocalNotifications.schedule({ notifications }).catch(() => {});
        }
        nativeIds.current = notifications.map((n) => n.id);
      })();

      return;
    }

    webTimeouts.current.forEach((id) => window.clearTimeout(id));
    webTimeouts.current = [];

    if (typeof window === 'undefined' || !('Notification' in window)) return;

    events.forEach((event) => {
      const fireDate = getFireDate(event);
      if (!fireDate) return;
      const delay = fireDate.getTime() - now;
      // setTimeout delays are capped at ~24.8 days (32-bit signed ms); agenda
      // events are always near-term so anything past that is just skipped.
      if (delay <= 0 || delay > 2_147_483_000) return;

      const timeoutId = window.setTimeout(() => {
        if (Notification.permission === 'granted') {
          new Notification(event.title, { body: notificationBody(event) });
        }
      }, delay);
      webTimeouts.current.push(timeoutId);
    });

    return () => {
      webTimeouts.current.forEach((id) => window.clearTimeout(id));
      webTimeouts.current = [];
    };
  }, [events]);
}
