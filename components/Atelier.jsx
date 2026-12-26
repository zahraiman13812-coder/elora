"use client";
import { useState, useRef } from "react";
import {
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  MoveHorizontal,
} from "lucide-react";
import { useSite } from "./Theme.jsx";
import Link from "next/link";

export default function Atelier({ items }) {
  const site = useSite();
  const [step, turn] = useState(0);
  const start = useRef(null),
    stage = useRef(null);
  const n = items.length;
  const index = ((step % n) + n) % n;
  const item = items[index];
  function move(delta) {
    turn((s) => s + delta);
  }
  function reset() {
    stage.current.style.setProperty("--tilt", "0deg");
    stage.current.style.setProperty("--rise", "0deg");
  }
  function pointer(e) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = stage.current.getBoundingClientRect();
    stage.current.style.setProperty(
      "--tilt",
      ((e.clientX - rect.left) / rect.width - 0.5) * 12 + "deg",
    );
    stage.current.style.setProperty(
      "--rise",
      (0.5 - (e.clientY - rect.top) / rect.height) * 7 + "deg",
    );
  }
  if (!item)
    return (
      <section className="section">
        <h1>
          {site.headline} {site.headline2}
        </h1>
        <p>{site.intro}</p>
        <Link className="btn dark" href="/shop">
          {site.cta}
        </Link>
      </section>
    );
  return (
    <section
      className="atelier"
      style={{ "--stage": 'url("' + site.background + '")' }}
      aria-label="ویترین سه‌بعدی الورا"
      onKeyDown={(e) => {
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          move(e.key === "ArrowRight" ? -1 : 1);
        }
      }}
    >
      <div className="atelier-copy">
        <span className="signature" lang="en">
          {site.signature}
        </span>
        <h1>
          {site.headline}
          <br /> {site.headline2}
        </h1>
        <p>{site.intro}</p>
        <Link className="btn dark" href="/shop">
          {site.cta} <ArrowLeft size={19} />
        </Link>
      </div>
      <div className="atelier-exhibit">
        <div
          className="atelier-stage"
          ref={stage}
          tabIndex={0}
          role="group"
          aria-label="چرخش با کشیدن یا کلیدهای جهت"
          onPointerMove={pointer}
          onPointerLeave={reset}
          onPointerCancel={() => {
            start.current = null;
            reset();
          }}
          onPointerDown={(e) => {
            start.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={(e) => {
            if (start.current === null) return;
            const dx = e.clientX - start.current;
            if (Math.abs(dx) > 22) move(dx > 0 ? -1 : 1);
            else {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = (e.clientX - rect.left) / rect.width;
              if (x < 0.32 || x > 0.68) move(x < 0.32 ? -1 : 1);
            }
            start.current = null;
            reset();
          }}
        >
          <div className="atelier-wheel">
            {items.map((p, i) => {
              let offset = (i - index + n) % n;
              if (offset > n / 2) offset -= n;
              return (
                <div
                  key={p.id}
                  className="atelier-frame"
                  style={{
                    opacity: Math.abs(offset) > 1 ? 0 : 1,
                    transform:
                      "translate(-50%,-50%) translateX(" +
                      offset * 83 +
                      "%) translateZ(" +
                      -Math.abs(offset) * 145 +
                      "px) rotateY(" +
                      -offset * 27 +
                      "deg)",
                  }}
                >
                  <img
                    src={p.image}
                    alt={p.name}
                    draggable={false}
                    fetchPriority={offset === 0 ? "high" : "low"}
                  />
                </div>
              );
            })}
          </div>
        </div>
        <div className="atelier-switch">
          <button
            aria-label="مدل قبلی"
            disabled={n < 2}
            onClick={() => move(-1)}
          >
            <ChevronRight />
          </button>
          <Link
            aria-live="polite"
            href={"/product/" + encodeURIComponent(item.slug)}
          >
            <small>
              {item.sample ? "نمونه نمایشی · " : ""}
              {(index + 1).toLocaleString("fa-IR")} از{" "}
              {n.toLocaleString("fa-IR")}
            </small>
            <strong>
              {item.name} <ArrowLeft size={16} />
            </strong>
          </Link>
          <button
            aria-label="مدل بعدی"
            disabled={n < 2}
            onClick={() => move(1)}
          >
            <ChevronLeft />
          </button>
        </div>
        <span className="drag-tip">
          <MoveHorizontal size={17} /> برای چرخاندن بکشید
        </span>
      </div>
    </section>
  );
}
