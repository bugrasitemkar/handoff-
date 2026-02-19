import React, { useState, useEffect, useRef } from 'react';

const HINT_TEXT = {
  frog: 'eat the frog first — tackle your hardest task before anything else.',
  shortNote: "You kept it light. Today's yours.",
  newYear: "last year's last thought.",
};

export default function MorningScreen({ greeting, content, onGotIt, onArchive, isNewYear, isShortNote }) {
  const [visible, setVisible] = useState(false);
  const [hintFrog, setHintFrog] = useState(false);
  const frogTimer = useRef(null);
  const crossfadeTimer = useRef(null);

  const isMonday = new Date().getDay() === 1;
  const pauseMs = isShortNote ? 1200 : 500;

  const permanentHint = isNewYear ? 'newYear' : isShortNote ? 'shortNote' : null;
  const activeHint = hintFrog ? 'frog' : permanentHint;

  // Crossfade: fade out → swap text → fade in
  const [displayedHint, setDisplayedHint] = useState(activeHint);
  const [hintVisible, setHintVisible] = useState(activeHint !== null);

  useEffect(() => {
    if (activeHint === displayedHint) return;
    clearTimeout(crossfadeTimer.current);
    if (displayedHint !== null && hintVisible) {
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

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), pauseMs);
    return () => { clearTimeout(timer); clearTimeout(frogTimer.current); clearTimeout(crossfadeTimer.current); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFrogEnter = () => {
    clearTimeout(frogTimer.current);
    setHintFrog(true);
    frogTimer.current = setTimeout(() => setHintFrog(false), 3000);
  };

  return (
    <div className="screen">
      <p className="greeting">{greeting}</p>
      <div className="hint-zone">
        <span className={`context-hint overflow${hintVisible ? ' visible' : ''}`}>
          {hintText}
        </span>
      </div>

      <div className={`morning-content ${visible ? 'visible' : ''}`}>
        <div className="note-row">
          <span
            className="frog"
            onMouseEnter={handleFrogEnter}
            style={isMonday ? { fontSize: '1.05rem' } : undefined}
          >
            🐸
          </span>
          <p className="note-text">{content}</p>
        </div>
      </div>
      <div className="footer">
        <button className="archive-link" onClick={onArchive} title="Archive">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <line x1="2" y1="3.5" x2="14" y2="3.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
            <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
            <line x1="2" y1="12.5" x2="9" y2="12.5" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"/>
          </svg>
        </button>
        <button className="action-btn" onClick={onGotIt}>Got it</button>
      </div>
    </div>
  );
}
