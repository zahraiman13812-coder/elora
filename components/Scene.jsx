"use client";
import { useEffect, useRef, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move3d,
  ArrowLeft,
} from "lucide-react";
import { useRotation } from "./Rotation.jsx";
import * as THREE from "three";
export default function Scene({ images = [], immersive = false, onProduct }) {
  const host = useRef(null),
    ctl = useRef(null),
    rotation = useRef(0);
  const [failed, setFailed] = useState(false),
    [zoom, setZoom] = useState(1);
  const key = images.map((x) => x.image).join("|");
  const n = images.length;
  const {
    index,
    position,
    shift,
    gestures,
    move: nav,
    reset: rewind,
    toggle,
  } = useRotation(host, n);
  useEffect(() => {
    rotation.current = position;
  }, [position]);
  useEffect(() => {
    const el = host.current;
    if (!el || !n) return;
    let renderer;
    setZoom(1);
    setFailed(false);
    const canvas = document.createElement("canvas"),
      context = canvas.getContext("webgl2", { antialias: true, alpha: true });
    if (!context) {
      setFailed(true);
      return;
    }
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context,
        antialias: true,
        alpha: true,
      });
    } catch {
      setFailed(true);
      return;
    }
    let rendered = false;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(42, 1, 0.1, 80);
    camera.position.set(0, 1.3, 9.3);
    camera.lookAt(0, 0.35, 0);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    scene.add(new THREE.AmbientLight(0xffefd7, 1.65));
    const dl = new THREE.DirectionalLight(0xffeed9, 3.2);
    dl.position.set(-5, 8, 7);
    dl.castShadow = true;
    dl.shadow.mapSize.set(1024, 1024);
    dl.shadow.camera.left = -7;
    dl.shadow.camera.right = 7;
    dl.shadow.camera.top = 7;
    dl.shadow.camera.bottom = -7;
    scene.add(dl);
    const fill = new THREE.PointLight(0xffebce, 18, 16);
    fill.position.set(4, 4, -3);
    scene.add(fill);
    const group = new THREE.Group();
    scene.add(group);
    const loader = new THREE.TextureLoader();
    const materials = [],
      textures = [],
      geometry = [];
    function mesh(g, m, parent = scene) {
      geometry.push(g);
      materials.push(m);
      const o = new THREE.Mesh(g, m);
      parent.add(o);
      return o;
    }
    const stone = new THREE.MeshStandardMaterial({
        color: 0xc2ad92,
        roughness: 0.72,
        metalness: 0.08,
      }),
      gold = new THREE.MeshStandardMaterial({
        color: 0xa18258,
        roughness: 0.25,
        metalness: 0.78,
      }),
      ivory = new THREE.MeshStandardMaterial({
        color: 0xf2e5d2,
        roughness: 0.76,
      });
    const base = mesh(new THREE.CylinderGeometry(3.55, 3.7, 0.28, 96), stone);
    base.position.y = -1.85;
    base.receiveShadow = true;
    const top = mesh(new THREE.CylinderGeometry(3.38, 3.38, 0.09, 96), ivory);
    top.position.y = -1.66;
    top.receiveShadow = true;
    for (const radius of [3.38, 3.48]) {
      const r = mesh(new THREE.TorusGeometry(radius, 0.025, 8, 100), gold);
      r.rotation.x = Math.PI / 2;
      r.position.y = -1.6;
    }
    const arch = mesh(
      new THREE.TorusGeometry(3.18, 0.065, 12, 100, Math.PI),
      gold,
    );
    arch.position.set(0, -1.62, -2.9);
    for (const x of [-3.18, 3.18]) {
      const post = mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 1.7, 12),
        gold,
      );
      post.position.set(x, -0.78, -2.9);
    }
    const floor = mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.02;
    floor.receiveShadow = true;
    const rad = Math.max(2.0, n * 0.355);
    images.forEach((p, i) => {
      const a = (i * 2 * Math.PI) / n,
        panel = new THREE.Group();
      panel.position.set(Math.sin(a) * rad, 0, Math.cos(a) * rad);
      panel.rotation.y = a;
      group.add(panel);
      const frame = mesh(new THREE.BoxGeometry(1.79, 2.77, 0.1), gold, panel);
      frame.castShadow = true;
      const board = mesh(new THREE.BoxGeometry(1.72, 2.7, 0.11), ivory, panel);
      const tex = loader.load(
        p.image,
        (texture) => {
          const aspect = texture.image.width / texture.image.height;
          const frameAspect = 1.58 / 2.33;
          texture.repeat.set(
            Math.min(1, frameAspect / aspect),
            Math.min(1, aspect / frameAspect),
          );
          texture.offset.set(
            (1 - texture.repeat.x) / 2,
            (1 - texture.repeat.y) / 2,
          );
          rendered = false;
        },
        undefined,
        () => {},
      );
      tex.colorSpace = THREE.SRGBColorSpace;
      textures.push(tex);
      const poster = mesh(
        new THREE.PlaneGeometry(1.58, 2.33),
        new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff }),
        panel,
      );
      poster.position.set(0, 0.06, 0.062);
      const pedestal = mesh(
        new THREE.CylinderGeometry(0.89, 1.05, 0.14, 48),
        stone,
        panel,
      );
      pedestal.position.y = -1.52;
      pedestal.castShadow = true;
    });
    let current = (-rotation.current * 2 * Math.PI) / n,
      frame = 0,
      desiredZoom = 1,
      actualZoom = 1,
      reduce = matchMedia("(prefers-reduced-motion: reduce)"),
      visible = true,
      isDisposed = false;
    ctl.current = {
      zoom(z) {
        desiredZoom = z;
      },
      reset() {
        desiredZoom = 1;
      },
    };
    const size = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (w && h) {
        rendered = false;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
    const observer = new ResizeObserver(size);
    observer.observe(el);
    size();
    const visibility = new IntersectionObserver(
      (entries) => (visible = entries[0]?.isIntersecting ?? true),
    );
    visibility.observe(el);

    const animate = () => {
      if (isDisposed) return;
      frame = requestAnimationFrame(animate);
      if (!visible || document.hidden) return;
      const target = (-rotation.current * 2 * Math.PI) / n;
      if (
        rendered &&
        Math.abs(target - current) < 0.0001 &&
        Math.abs(desiredZoom - actualZoom) < 0.0001
      )
        return;
      current += (target - current) * (reduce.matches ? 1 : 0.16);
      group.rotation.y = current;
      group.children.forEach((panel) => {
        const facing = Math.cos(panel.rotation.y + current);
        panel.scale.setScalar(THREE.MathUtils.smoothstep(facing, -0.22, 0.27));
        panel.visible = panel.scale.x > 0.001;
      });
      actualZoom += (desiredZoom - actualZoom) * (reduce.matches ? 1 : 0.12);
      camera.position.z = Math.max(9.1, 2.4 + 7.7 / camera.aspect) / actualZoom;
      camera.lookAt(0, -0.12, 0);
      renderer.render(scene, camera);
      rendered = true;
    };
    animate();
    return () => {
      isDisposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      [...new Set(geometry)].forEach((g) => g.dispose());
      [...new Set(materials)].forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      ctl.current = null;
    };
  }, [key, n]);

  function changeZoom(d) {
    setZoom((z) => {
      const next = Math.max(
        0.85,
        Math.min(1.35, Math.round((z + d) * 100) / 100),
      );
      ctl.current?.zoom(next);
      return next;
    });
  }
  function reset() {
    rewind();
    setZoom(1);
    ctl.current?.reset();
  }
  if (!n) return null;
  return (
    <div className={"scene-wrap " + (immersive ? "immersive-scene" : "")}>
      <div
        className="scene-viewport"
        ref={host}
        tabIndex={0}
        aria-label="ویترین چرخان سه‌بعدی"
        {...gestures}
        data-dragging={!!shift}
      >
        {failed && (
          <div className="css-showroom" style={{ "--zoom": zoom }}>
            <div className="css-platform" />
            <div
              className="css-ring"
              style={{
                transform:
                  "translateZ(-210px) rotateY(" +
                  (-position * 360) / n +
                  "deg)",
              }}
            >
              {images.map((p, i) => (
                <div
                  className="css-panel"
                  key={p.id}
                  style={{
                    transform:
                      "rotateY(" + (i * 360) / n + "deg) translateZ(210px)",
                  }}
                >
                  <img draggable={false} src={p.image} alt={p.name} />
                  <span>{p.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="scene-toolbar">
        <div className="scene-controls">
          <button onClick={() => nav(-1)} aria-label="مدل قبلی">
            <ChevronRight />
          </button>
          <div className="scene-current">
            <span>{images[index]?.name}</span>
            <small>
              {(index + 1).toLocaleString("fa-IR")} از{" "}
              {n.toLocaleString("fa-IR")}
            </small>
          </div>
          <button onClick={() => nav(1)} aria-label="مدل بعدی">
            <ChevronLeft />
          </button>
        </div>
        <div className="zoom-controls">
          {toggle}
          <button
            onClick={() => changeZoom(0.1)}
            disabled={zoom >= 1.35}
            aria-label="بزرگ‌نمایی"
          >
            <ZoomIn size={20} />
          </button>
          <button
            onClick={() => changeZoom(-0.1)}
            disabled={zoom <= 0.85}
            aria-label="کوچک‌نمایی"
          >
            <ZoomOut size={20} />
          </button>
          <button onClick={reset} aria-label="بازنشانی ویترین">
            <RotateCcw size={19} />
          </button>
        </div>
        {onProduct && (
          <button className="btn dark" onClick={() => onProduct(images[index])}>
            جزئیات محصول <ArrowLeft size={17} />
          </button>
        )}
      </div>
      <p className="scene-help">
        <Move3d size={16} /> برای چرخاندن ویترین، بکشید یا از کلیدهای جهت
        استفاده کنید.
      </p>
      {failed && (
        <p className="scene-help">
          حالت سه‌بعدی سبک برای دستگاه‌های بدون WebGL
        </p>
      )}
    </div>
  );
}
