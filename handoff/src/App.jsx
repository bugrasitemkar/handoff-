import React, { useState, useEffect } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import EveningScreen from './EveningScreen';
import MorningScreen from './MorningScreen';
import ArchiveScreen from './ArchiveScreen';
import { loadEntries, appendEntry, clearEntries, getScreenState, getLastEveningContent, getStreak } from './storage';

export default function App() {
  const [entries, setEntries] = useState([]);
  const [screen, setScreen] = useState('evening');
  const [view, setView] = useState('main'); // 'main' or 'archive'
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadEntries().then((data) => {
      setEntries(data);
      setScreen(getScreenState(data));
      setLoaded(true);
    });
  }, []);

  const handleHandoff = async (content) => {
    try {
      const entry = { timestamp: new Date().toISOString(), type: 'evening', content };
      const updated = await appendEntry(entry);
      setEntries(updated);
      await getCurrentWindow().hide();
      setScreen('morning');
    } catch (err) {
      alert('Hand off failed: ' + String(err));
    }
  };

  const handleGotIt = async () => {
    const entry = { timestamp: new Date().toISOString(), type: 'morning', content: null };
    const updated = await appendEntry(entry);
    setEntries(updated);
    setScreen('evening');
  };

  const getDayName = () => new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const mode = screen === 'morning' ? 'morning' : 'evening';

  const now = new Date();
  const isNewYear = now.getMonth() === 0 && now.getDate() === 1;
  const streak = getStreak(entries);
  const noteContent = getLastEveningContent(entries);
  const isShortNote = noteContent !== null && noteContent.trim().length < 15;

  useEffect(() => {
    document.body.setAttribute('data-mode', mode);
  }, [mode]);

  // Feature 10 — Twilight Gradient: apply once on mount when in evening mode
  useEffect(() => {
    if (mode !== 'evening') return;
    const h = now.getHours();
    const min = now.getMinutes();
    const minuteOfDay = h * 60 + min;
    const start = 17 * 60; // 17:00
    const end = 19 * 60;   // 19:00
    if (minuteOfDay >= start && minuteOfDay < end) {
      const ratio = (minuteOfDay - start) / (end - start);
      // Interpolate --bg from #0d0d0d toward #120d08
      const bgR = Math.round(0x0d + (0x12 - 0x0d) * ratio);
      const bgG = Math.round(0x0d + (0x0d - 0x0d) * ratio);
      const bgB = Math.round(0x0d + (0x08 - 0x0d) * ratio);
      // Interpolate --text-muted from #6b6560 toward #7a6a58
      const tmR = Math.round(0x6b + (0x7a - 0x6b) * ratio);
      const tmG = Math.round(0x65 + (0x6a - 0x65) * ratio);
      const tmB = Math.round(0x60 + (0x58 - 0x60) * ratio);
      const toHex = (v) => v.toString(16).padStart(2, '0');
      document.documentElement.style.setProperty(
        '--bg', `#${toHex(bgR)}${toHex(bgG)}${toHex(bgB)}`
      );
      document.documentElement.style.setProperty(
        '--text-muted', `#${toHex(tmR)}${toHex(tmG)}${toHex(tmB)}`
      );
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loaded) return null;

  const handleClear = async () => {
    const updated = await clearEntries();
    setEntries(updated);
    setScreen('evening');
    setView('main');
  };

  if (view === 'archive') {
    return (
      <div>
        <ArchiveScreen entries={entries} onBack={() => setView('main')} onClear={handleClear} />
      </div>
    );
  }

  return (
    <div>
      {screen === 'morning' ? (
        <MorningScreen
          greeting={`${getDayName()} morning`}
          content={noteContent}
          onGotIt={handleGotIt}
          onArchive={() => setView('archive')}
          isNewYear={isNewYear}
          isShortNote={isShortNote}
        />
      ) : (
        <EveningScreen
          greeting={`${getDayName()} evening`}
          onHandoff={handleHandoff}
          onArchive={() => setView('archive')}
          streak={streak}
        />
      )}
    </div>
  );
}
