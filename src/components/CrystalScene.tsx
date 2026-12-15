"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
/** Lightweight Three.js crystal: faceted icosahedron + orbiting particles. Respects reduced-motion, pauses off-screen. */
export default function CrystalScene({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = () => el.clientWidth || 600, H = () => el.clientHeight || 420;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, W() / H(), 0.1, 100); camera.position.set(0, 0.6, 7);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W(), H());
    el.appendChild(renderer.domElement);
    const group = new THREE.Group(); scene.add(group);
    const geo = new THREE.IcosahedronGeometry(1.9, 0);
    const solid = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0x39c6f4, transparent: true, opacity: 0.16, roughness: 0.15, metalness: 0.1, flatShading: true }));
    const wire = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xa5e8ff, wireframe: true, transparent: true, opacity: 0.5 }));
    const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), new THREE.MeshBasicMaterial({ color: 0xf5fbff, wireframe: true, transparent: true, opacity: 0.7 }));
    group.add(solid, wire, inner);
    const pts = new THREE.BufferGeometry(); const N = 260; const pos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { const r = 3 + Math.random() * 2.5, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1); pos[i*3] = r * Math.sin(p) * Math.cos(t); pos[i*3+1] = r * Math.cos(p) * 0.6; pos[i*3+2] = r * Math.sin(p) * Math.sin(t); }
    pts.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const points = new THREE.Points(pts, new THREE.PointsMaterial({ color: 0xa5e8ff, size: 0.045, transparent: true, opacity: 0.75 }));
    scene.add(points);
    scene.add(new THREE.AmbientLight(0xffffff, 1.2)); const l = new THREE.PointLight(0x39c6f4, 18); l.position.set(3, 3, 4); scene.add(l);
    let mx = 0, my = 0, raf = 0, visible = true;
    const onMove = (e: PointerEvent) => { mx = (e.clientX / innerWidth - 0.5); my = (e.clientY / innerHeight - 0.5); };
    const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.05 }); io.observe(el);
    const onResize = () => { camera.aspect = W() / H(); camera.updateProjectionMatrix(); renderer.setSize(W(), H()); };
    window.addEventListener("resize", onResize); window.addEventListener("pointermove", onMove);
    const tick = () => { raf = requestAnimationFrame(tick); if (!visible) return; if (!reduced) { group.rotation.y += 0.004; group.rotation.x += 0.0015; inner.rotation.y -= 0.01; points.rotation.y += 0.0006; } group.rotation.x += (my * 0.35 - group.rotation.x) * 0.04; group.rotation.y += (mx * 0.4 - (group.rotation.y % (Math.PI * 2))) * 0.01; renderer.render(scene, camera); };
    tick();
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", onResize); window.removeEventListener("pointermove", onMove); renderer.dispose(); el.removeChild(renderer.domElement); geo.dispose(); };
  }, []);
  return <div ref={ref} className={className} aria-hidden="true" />;
}
