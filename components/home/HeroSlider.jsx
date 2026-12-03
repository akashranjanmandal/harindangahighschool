"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Img from "../Img";
import { Chevron, ChevronLeft } from "../Icons";

/* Hero photo carousel.
   - Every photo fills the whole frame (cover). The admin picks which part of each photo
     stays in view (Top / Upper / Center / Bottom), so faces and key subjects are not cut off.
   - Slides move in one direction and loop for ever: after the last photo the first one
     slides in next (no jumping back).
   - Auto-advances; left/right buttons and swipe also work. Pauses on hover/focus, on
     request, and for visitors who prefer reduced motion. */
const FOCUS = { top: "12%", upper: "35%", center: "50%", bottom: "88%" };

export default function HeroSlider({ slides, media }) {
  const N = slides.length;
  const many = N > 1;
  const [st, setSt] = useState({ cur: 0, prev: null, dir: 1 });
  const [hold, setHold] = useState(false);
  const [paused, setPaused] = useState(false);
  const touch = useRef(null);

  const go = useCallback((d) => setSt((s) => ({ cur: (s.cur + d + N) % N, prev: s.cur, dir: d })), [N]);
  const jump = (n) => setSt((s) => (n === s.cur ? s : { cur: n, prev: s.cur, dir: n > s.cur ? 1 : -1 }));

  useEffect(() => {
    if (!many || hold || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go(1), 5500);
    return () => clearInterval(t);
  }, [many, hold, paused, go, st.cur]);

  const klass = (n) => {
    const way = st.dir > 0 ? "next" : "prev";
    if (n === st.cur) return st.prev === null ? "is-on" : `is-on in-${way}`;
    if (n === st.prev) return `is-out out-${way}`;
    return "";
  };

  return (
    <div className="hero-stage" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div
        className="hero-frame"
        aria-roledescription="carousel"
        aria-label="Photographs of the school"
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current == null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          touch.current = null;
          if (many && Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        }}
      >
        {slides.map((s, n) => (
          <figure className={`hero-slide ${klass(n)}`} key={s.image + n} aria-hidden={n === st.cur ? undefined : true} style={{ "--fp": `50% ${FOCUS[s.focus] || FOCUS.upper}` }}>
            <div className="hero-slide__fg">
              <Img id={s.image} media={media} priority={n === 0} sizes="(min-width:980px) 46vw, 92vw" quality={75} alt={s.caption || ""} />
            </div>
            {s.caption && <figcaption className="hero-slide__cap">{s.caption}</figcaption>}
          </figure>
        ))}
        {many && (
          <>
            <button className="hero-arrow hero-arrow--prev" onClick={() => go(-1)} aria-label="Previous photo">
              <ChevronLeft />
            </button>
            <button className="hero-arrow hero-arrow--next" onClick={() => go(1)} aria-label="Next photo">
              <Chevron />
            </button>
          </>
        )}
      </div>
      {many && (
        <div className="hero-dots">
          {slides.map((s, n) => (
            <button key={s.image + n} className="hero-dot" aria-label={`Show photo ${n + 1} of ${N}`} aria-current={n === st.cur ? "true" : undefined} onClick={() => jump(n)} />
          ))}
          <button className="hero-pause" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play slideshow" : "Pause slideshow"}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{paused ? <path d="M8 5.5v13l11-6.5z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}</svg>
          </button>
        </div>
      )}
    </div>
  );
}
