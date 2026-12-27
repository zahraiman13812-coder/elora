"use client";
import { useRotation } from "./Rotation.jsx";
import { useRef } from "react";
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
  const stage = useRef(null);
  const n = items.length;
  const { index, shift, move, gestures, toggle, playing } = useRotation(
    stage,
    n,
    true,
  );
  const item = items[index];
  function reset() {
    stage.current.style.setProperty("--tilt", "0deg");
    stage.current.style.setProperty("--rise", "0deg");
  }
  function pointer(e) {
    gestures.onPointerMove(e);
    if (e.pointerType !== "mouse" || e.buttons) return;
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
          {...gestures}
          onPointerMove={pointer}
          onPointerLeave={reset}
          data-dragging={!!shift}
        >
          <div className="atelier-wheel">
            {items.map((p, i) => {
              let offset = (i - index + n) % n;
              if (offset > n / 2) offset -= n;
              if (n === 2 && offset === 1 && shift < 0) offset = -1;
              offset -= shift;
              return (
                <div
                  key={p.id}
                  className="atelier-frame"
                  style={{
                    opacity: Math.min(1, Math.max(0, 2 - Math.abs(offset))),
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
            aria-live={playing ? "off" : "polite"}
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
          {toggle}
          <MoveHorizontal size={17} /> برای چرخاندن بکشید
        </span>
      </div>
    </section>
  );
}
