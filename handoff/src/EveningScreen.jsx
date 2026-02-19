import React, { useState, useRef, useEffect } from 'react';

const MAX_LINES = 4;

// Priority: higher number wins. overflow always interrupts; others are first-in-wins.
const HINT_PRIORITY = { ghost: 1, sunday: 2, overflow: 3 };
const HINT_TEXT = {
  overflow: "don't overcommit — tomorrow deserves a fresh start.",
  sunday: 'Even on a Sunday?',
  ghost: 'Begin.',
};

export default function EveningScreen({ greeting, onHandoff, onArchive, streak }) {
  const [content, setContent] = useState('');
  // Track which hints are independently active
  const [hintOverflow, setHintOverflow] = useState(false);
  const [hintSunday, setHintSunday] = useState(false);
  const [hintGhost, setHintGhost] = useState(false);

  const textareaRef = useRef(null);
  const overflowTimer = useRef(null);
  const sundayTimer = useRef(null);
  const ghostIdleTimer = useRef(null);
  const ghostShowTimer = useRef(null);
  const ghostTriggered = useRef(false);

  const now = new Date();
  const isFriday = now.getDay() === 5;
  const isSunday = now.getDay() === 0;
  const isLateNight = now.getHours() >= 23;

  const buttonLabel = isFriday ? 'Have a good weekend' : 'Hand off';
  const placeholder = isLateNight ? "It's late. Keep it short." : "What's on your mind for tomorrow?";

  // Derive which hint to display: highest priority active hint wins.
  const activeHint = hintOverflow ? 'overflow' : hintSunday ? 'sunday' : hintGhost ? 'ghost' : null;

  // Crossfade: fade out → swap text → fade in when activeHint changes
  const [displayedHint, setDisplayedHint] = useState(activeHint);
  const [hintVisible, setHintVisible] = useState(activeHint !== null);
  const crossfadeTimer = useRef(null);

  useEffect(() => {
    if (activeHint === displayedHint) return;
    clearTimeout(crossfadeTimer.current);
    if (displayedHint !== null && hintVisible) {
      // fade out current, then swap and fade in new
      setHintVisible(false);
      crossfadeTimer.current = setTimeout(() => {
        setDisplayedHint(activeHint);
        if (activeHint !== null) setHintVisible(true);
      }, 400);
    } else {
      setDisplayedHint(activeHint);
      if (activeHint !== null) setHintVisible(true);
    }
  }, [activeHint]); // eslint-disable-line react-hooks/exhaustive-deps

  const hintText = displayedHint ? HINT_TEXT[displayedHint] : '';
  // Ghost class only during fade-in (gives 2s fade-in, normal 400ms fade-out)
  const isGhostFadeIn = displayedHint === 'ghost' && hintVisible;

  // Try to show a hint — respects first-in-wins except overflow which always interrupts
  const tryShowHint = (type, setFn, duration, clearTimer, timerRef) => {
    const priority = HINT_PRIORITY[type];
    // overflow always interrupts; others only show if nothing higher/equal is up
    if (type !== 'overflow' && activeHint && HINT_PRIORITY[activeHint] >= priority) return;
    setFn(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setFn(false), duration);
  };

  useEffect(() => {
    textareaRef.current?.focus();
    return () => {
      clearTimeout(overflowTimer.current);
      clearTimeout(sundayTimer.current);
      clearTimeout(ghostIdleTimer.current);
      clearTimeout(ghostShowTimer.current);
    };
  }, []);

  const handleSubmit = () => {
    if (!content.trim()) return;
    onHandoff(content.trim());
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && content.trim()) {
      handleSubmit();
      return;
    }
    if (e.key === 'Enter') {
      const lines = content.split('\n').length;
      if (lines >= MAX_LINES) {
        e.preventDefault();
        // overflow always interrupts
        setHintOverflow(true);
        clearTimeout(overflowTimer.current);
        overflowTimer.current = setTimeout(() => setHintOverflow(false), 3000);
      }
    }
  };

  const handleChange = (e) => {
    const lines = e.target.value.split('\n');
    if (lines.length > MAX_LINES) return;
    setContent(e.target.value);
    // Reset ghost on typing
    if (e.target.value !== '') {
      clearTimeout(ghostIdleTimer.current);
      clearTimeout(ghostShowTimer.current);
      setHintGhost(false);
      ghostTriggered.current = false;
    }
  };

  const handleFocus = () => {
    // Sunday hint — first-in-wins
    if (isSunday) {
      tryShowHint('sunday', setHintSunday, 3000, clearTimeout, sundayTimer);
    }
    // Ghost "Begin." — 8s idle, once per focus session
    if (!ghostTriggered.current) {
      ghostIdleTimer.current = setTimeout(() => {
        if (content === '') {
          ghostTriggered.current = true;
          tryShowHint('ghost', setHintGhost, 3000, clearTimeout, ghostShowTimer);
        }
      }, 8000);
    }
  };

  const handleBlur = () => {
    clearTimeout(ghostIdleTimer.current);
    clearTimeout(ghostShowTimer.current);
    setHintGhost(false);
    ghostTriggered.current = false;
  };

  // Streak dot tiers
  let dotSize = 0, dotOpacity = 0;
  if (streak >= 30) { dotSize = 11; dotOpacity = 0.8; }
  else if (streak >= 10) { dotSize = 8; dotOpacity = 0.6; }
  else if (streak >= 5) { dotSize = 5; dotOpacity = 0.4; }

  return (
    <div className="screen" style={{ position: 'relative' }}>
      {dotSize > 0 && (
        <span style={{
          position: 'absolute', top: '1rem', left: '1rem',
          width: dotSize, height: dotSize, borderRadius: '50%',
          background: 'var(--accent)', opacity: dotOpacity,
          display: 'inline-block', pointerEvents: 'none',
        }} />
      )}

      <p className="greeting">{greeting}</p>

      <div className="hint-zone">
        <span className={`context-hint overflow${hintVisible ? ' visible' : ''}${isGhostFadeIn ? ' ghost' : ''}`}>
          {hintText}
        </span>
      </div>

      <div className="textarea-wrapper">
        <textarea
          ref={textareaRef}
          className="content-input"
          value={content}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholder={placeholder}
        />
      </div>

      <div className="footer">
        <button className="archive-link" onClick={onArchive} title="Archive">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
            <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
            <line x1="2" y1="12.5" x2="9" y2="12.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
          </svg>
        </button>
        <button className="action-btn" disabled={!content.trim()} onClick={handleSubmit}>
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}
