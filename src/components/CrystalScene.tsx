"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { LogoMark } from "./Logo";

/** Lightweight Three.js hero: a faceted crystal with orbiting points of light.
 *  - Loaded lazily (dynamic import with ssr:false) so it never blocks first paint.
 *  - Respects prefers-reduced-motion: renders one composed frame and stops.
 *  - Falls back to a static, designed mark when WebGL is unavailable. */
export default function CrystalScene({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setFallback(true);
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => el.clientWidth || 600;
    const H = () => el.clientHeight || 420;
    const css = getComputedStyle(document.documentElement);
    const accent = new THREE.Color((css.getPropertyValue("--accent") || "#0066cc").trim());
    const soft = accent.clone().lerp(new THREE.Color("#ffffff"), 0.45);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, W() / H(), 0.1, 100);
    camera.position.set(0, 0.5, 7.2);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W(), H());
    renderer.domElement.style.display = "block";
    el.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);
    const geo = new THREE.IcosahedronGeometry(1.85, 0);
    const solid = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: accent, transparent: true, opacity: 0.2, roughness: 0.18, metalness: 0.05, flatShading: true }));
    const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: accent, wireframe: true, transparent: true, opacity: 0.55 }));
    const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), new THREE.MeshBasicMaterial({ color: soft, wireframe: true, transparent: true, opacity: 0.75 }));
    group.add(solid, wire, inner);

    const pts = new THREE.BufferGeometry();
    const N = 220;
    const pos = new Float32Array(N * 3);
    // Deterministic pseudo-random layout so every render composes the same picture.
    let seed = 7;
    const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < N; i++) {
      const r = 3 + rand() * 2.4, t = rand() * Math.PI * 2, p = Math.acos(2 * rand() - 1);
      pos[i * 3] = r * Math.sin(p) * Math.cos(t);
      pos[i * 3 + 1] = r * Math.cos(p) * 0.6;
      pos[i * 3 + 2] = r * Math.sin(p) * Math.sin(t);
    }
    pts.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(pts, new THREE.PointsMaterial({ color: accent, size: 0.04, transparent: true, opacity: 0.6 }));
    scene.add(points);
    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const light = new THREE.PointLight(accent, 14);
    light.position.set(3, 3, 4);
    scene.add(light);

    let raf = 0;
    let visible = true;
    const io = new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }, { threshold: 0.05 });
    io.observe(el);
    const onResize = () => { camera.aspect = W() / H(); camera.updateProjectionMatrix(); renderer.setSize(W(), H()); if (reduced) renderer.render(scene, camera); };
    window.addEventListener("resize", onResize);

    if (reduced) {
      group.rotation.set(0.35, 0.6, 0.1);
      renderer.render(scene, camera);
    } else {
      const tick = () => {
        raf = requestAnimationFrame(tick);
        if (!visible) return;
        group.rotation.y += 0.0035;
        group.rotation.x += 0.0012;
        inner.rotation.y -= 0.008;
        points.rotation.y += 0.0005;
        renderer.render(scene, camera);
      };
      tick();
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
      geo.dispose();
    };
  }, []);

  return (
    <div ref={ref} className={className} data-hero-visual aria-hidden="true">
      {fallback && (
        <div className="grid h-full w-full place-items-center">
          <div className="grid h-56 w-56 place-items-center rounded-full border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-2)]">
            <LogoMark size={112} />
          </div>
        </div>
      )}
    </div>
  );
}
