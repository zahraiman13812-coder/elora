"use client";
import { useState, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

export default function Gallery({ product, tilt, resetTilt }) {
  const photos = [...new Set([product.image, ...(product.gallery || [])])];
  const [index, set] = useState(0),
    [zoom, toggle] = useState(false);
  const dialog = useRef(null),
    touch = useRef(null);
  const select = (i) => {
    set((i + photos.length) % photos.length);
    toggle(false);
  };
  const alt = product.name + " · تصویر " + (index + 1).toLocaleString("fa-IR");
  const gestures = {
    onTouchStart: (e) => {
      touch.current = e.touches.length === 1 ? e.touches[0].clientX : null;
    },
    onTouchEnd: (e) => {
      if (zoom || touch.current === null) return;
      const dx = e.changedTouches[0].clientX - touch.current;
      if (Math.abs(dx) > 40) select(index + (dx < 0 ? 1 : -1));
      touch.current = null;
    },
  };
  const controls = photos.length > 1 && (
    <>
      <button
        type="button"
        aria-label="عکس قبلی"
        onClick={() => select(index - 1)}
      >
        <ChevronRight />
      </button>
      <span aria-live="polite">
        {(index + 1).toLocaleString("fa-IR")} از{" "}
        {photos.length.toLocaleString("fa-IR")}
      </span>
      <button
        type="button"
        aria-label="عکس بعدی"
        onClick={() => select(index + 1)}
      >
        <ChevronLeft />
      </button>
    </>
  );
  return (
    <div
      onKeyDown={(e) => {
        if (["ArrowRight", "ArrowLeft"].includes(e.key)) {
          e.preventDefault();
          select(index + (e.key === "ArrowLeft" ? 1 : -1));
        }
      }}
    >
      <div
        className="detail-photo tilt-card"
        onPointerMove={tilt}
        onPointerLeave={resetTilt}
        {...gestures}
      >
        <button
          type="button"
          className="gallery-main"
          aria-label="نمایش عکس در ابعاد بزرگ"
          onClick={() => dialog.current.showModal()}
        >
          <img src={photos[index]} alt={alt} />
          <Maximize2 />
        </button>
        {product.sample && <span className="sample-label">تصویر نمونه</span>}
      </div>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.map((src, i) => (
            <button
              type="button"
              key={src}
              onClick={() => select(i)}
              aria-pressed={i === index}
              aria-label={"عکس " + (i + 1)}
            >
              <img alt="" src={src} />
            </button>
          ))}
        </div>
      )}
      <dialog
        className="photo-dialog"
        ref={dialog}
        onClose={() => toggle(false)}
        aria-label={product.name}
      >
        <div className="gallery-tools">
          {controls}
          <button
            type="button"
            aria-label={zoom ? "کوچک‌نمایی" : "بزرگ‌نمایی"}
            onClick={() => toggle(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
          <button
            type="button"
            onClick={() => dialog.current.close()}
            aria-label="بستن عکس"
          >
            <X />
          </button>
        </div>
        <div
          className={"zoom-photo" + (zoom ? " magnified" : "")}
          {...gestures}
        >
          <img src={photos[index]} alt={alt} />
        </div>
      </dialog>
    </div>
  );
}
