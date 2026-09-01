// Deliberately small, dependency-free natural-language date/time parser for
// Quick Add. Recognized Turkish keywords are stripped from the title once
// matched so "Analyze TKC Friday at 14:00" becomes { title: "Analyze TKC",
// date: <upcoming Friday>, time: "14:00" }. This is the seed the spec asks
// for — the parsing surface is isolated here so a fuller implementation
// can replace it later without touching any form component.

import { addDays, toISODate, todayISO } from './date';

export interface ParsedQuickAdd {
  title: string;
  date?: string;
  time?: string;
}

const WEEKDAYS: Record<string, number> = {
  pazar: 0,
  pazartesi: 1,
  salı: 2,
  sali: 2,
  çarşamba: 3,
  carsamba: 3,
  perşembe: 4,
  persembe: 4,
  cuma: 5,
  cumartesi: 6,
};

function nextWeekday(targetDow: number): string {
  const today = new Date();
  const cur = today.getDay();
  let diff = targetDow - cur;
  if (diff <= 0) diff += 7;
  return toISODate(new Date(today.getFullYear(), today.getMonth(), today.getDate() + diff));
}

export function parseQuickAddText(input: string): ParsedQuickAdd {
  let text = input;
  let date: string | undefined;
  let time: string | undefined;

  const timeMatch = text.match(/\bsaat\s+(\d{1,2})[:.]?(\d{2})?\b/i) ?? text.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (timeMatch) {
    const h = timeMatch[1].padStart(2, '0');
    const m = (timeMatch[2] ?? '00').padStart(2, '0');
    time = `${h}:${m}`;
    text = text.replace(timeMatch[0], '').trim();
  }

  if (/\bbugün\b/i.test(text)) {
    date = todayISO();
    text = text.replace(/\bbugün\b/i, '').trim();
  } else if (/\byarın\b/i.test(text)) {
    date = addDays(todayISO(), 1);
    text = text.replace(/\byarın\b/i, '').trim();
  } else {
    for (const [name, dow] of Object.entries(WEEKDAYS)) {
      const re = new RegExp(`\\b${name}\\b`, 'i');
      if (re.test(text)) {
        date = nextWeekday(dow);
        text = text.replace(re, '').trim();
        break;
      }
    }
  }

  text = text.replace(/\s{2,}/g, ' ').trim();
  return { title: text || input.trim(), date, time };
}
