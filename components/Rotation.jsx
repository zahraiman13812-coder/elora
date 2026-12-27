"use client";
import { useEffect, useRef, useState } from "react";
import { Play, Pause } from "lucide-react";

export function useRotation(ref, count, sideTap = false) {
  const [step, setStep] = useState(0);
  const [shift, slide] = useState(0);
  const [playing, play] = useState(false);
  const drag = useRef(null);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => play(!media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || count < 2 || !playing) return;
    let timer;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearInterval(timer);
        if (entry.isIntersecting)
          timer = setInterval(() => {
            if (!document.hidden && !drag.current) setStep((v) => v + 1);
          }, 4800);
      },
      { threshold: 0.25 },
    );
    observer.observe(el);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [count, playing, ref]);
  function move(delta) {
    play(false);
    setStep((s) => s + delta);
  }
  function reset() {
    play(false);
    slide(0);
    setStep(0);
    drag.current = null;
  }
  function cancel() {
    drag.current = null;
    slide(0);
  }
  const gestures = {
    onPointerDown(e) {
      if (count < 2 || !e.isPrimary || e.button !== 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        width: rect.width,
        left: rect.left,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove(e) {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      const dx = d.x - e.clientX;
      if (Math.abs(dx) > 5) play(false);
      slide(Math.max(-1, Math.min(1, dx / Math.min(260, d.width * 0.43))));
    },
    onPointerUp(e) {
      const d = drag.current;
      if (!d || e.pointerId !== d.id) return;
      const dx = d.x - e.clientX,
        x = (e.clientX - d.left) / d.width;
      if (Math.abs(dx) > 22) move(Math.sign(dx));
      else if (sideTap && Math.abs(dx) < 7 && (x < 0.32 || x > 0.68))
        move(x < 0.32 ? -1 : 1);
      cancel();
    },
    onPointerCancel: cancel,
    onLostPointerCapture: cancel,
    onFocus(e) {
      if (e.target.matches(":focus-visible")) play(false);
    },
    onKeyDown(e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        move(e.key === "ArrowRight" ? -1 : 1);
      }
    },
  };
  const toggle =
    count > 1 ? (
      <button
        type="button"
        className="rotation-toggle"
        aria-label={playing ? "توقف چرخش" : "شروع چرخش"}
        onClick={() => play((p) => !p)}
      >
        {playing ? <Pause size={17} /> : <Play size={17} />}
      </button>
    ) : null;
  return {
    index: count ? ((step % count) + count) % count : 0,
    position: step + shift,
    shift,
    gestures,
    move,
    reset,
    toggle,
    playing,
  };
}
