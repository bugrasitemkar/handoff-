import { readTextFile, writeTextFile, mkdir, exists } from '@tauri-apps/plugin-fs';
import { homeDir, join } from '@tauri-apps/api/path';

const DIR_NAME = '.handoff';
const FILE_NAME = 'entries.json';

async function getFilePath() {
  const home = await homeDir();
  const dir = await join(home, DIR_NAME);
  const file = await join(dir, FILE_NAME);
  return { dir, file };
}

export async function loadEntries() {
  try {
    const { dir, file } = await getFilePath();
    const dirExists = await exists(dir);
    if (!dirExists) {
      await mkdir(dir, { recursive: true });
    }
    const fileExists = await exists(file);
    if (!fileExists) {
      await writeTextFile(file, '[]');
      return [];
    }
    const raw = await readTextFile(file);
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function appendEntry(entry) {
  const entries = await loadEntries();

  if (entry.type === 'evening') {
    const today = new Date().toDateString();
    const lastEvening = [...entries].reverse().find(e => e.type === 'evening');
    if (lastEvening && new Date(lastEvening.timestamp).toDateString() === today) {
      lastEvening.content = entry.content;
      lastEvening.timestamp = entry.timestamp;
      const { file } = await getFilePath();
      await writeTextFile(file, JSON.stringify(entries, null, 2));
      return entries;
    }
  }

  entries.push(entry);
  const { file } = await getFilePath();
  await writeTextFile(file, JSON.stringify(entries, null, 2));
  return entries;
}

export async function clearEntries() {
  const { file } = await getFilePath();
  await writeTextFile(file, '[]');
  return [];
}

export function getScreenState(entries) {
  if (entries.length === 0) return 'evening';
  const last = entries[entries.length - 1];
  if (last.type === 'evening') return 'morning';
  return 'evening';
}

export function getLastEveningContent(entries) {
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i].type === 'evening') return entries[i].content;
  }
  return null;
}

// Returns a date string "YYYY-MM-DD" in local time for a given Date object
function toLocalDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Count consecutive days (ending today or yesterday) that have at least one evening entry.
export function getStreak(entries) {
  const eveningDates = new Set();
  for (const entry of entries) {
    if (entry.type === 'evening') {
      eveningDates.add(toLocalDate(new Date(entry.timestamp)));
    }
  }

  if (eveningDates.size === 0) return 0;

  const todayDate = new Date();
  const today = toLocalDate(todayDate);
  const yesterdayDate = new Date(todayDate);
  yesterdayDate.setDate(todayDate.getDate() - 1);
  const yesterday = toLocalDate(yesterdayDate);

  let cursor;
  if (eveningDates.has(today)) {
    cursor = new Date(todayDate);
  } else if (eveningDates.has(yesterday)) {
    cursor = new Date(yesterdayDate);
  } else {
    return 0;
  }

  let count = 0;
  while (eveningDates.has(toLocalDate(cursor))) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return count;
}
