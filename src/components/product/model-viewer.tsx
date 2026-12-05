"use client";
/**
 * Visualizador 3D interativo (three.js): carrega um STL PÚBLICO de prévia
 * e permite girar (arrastar), dar zoom (scroll/pinça) e trocar a cor.
 * O three.js é carregado sob demanda (import dinâmico) para não pesar nas outras páginas.
 */
import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";

const COLORS = ["#a78bfa", "#22d3ee", "#f43f5e", "#facc15", "#22c55e", "#e5e7eb", "#64748b"];

export function ModelViewer({ url, autoRotate = true, className = "", showControls = true, initialColor = "#a78bfa" }: { url: string; autoRotate?: boolean; className?: string; showControls?: boolean; initialColor?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const api = useRef<{ setColor: (c: string) => void; reset: () => void } | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [color, setColor] = useState(initialColor);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const { STLLoader } = await import("three/examples/jsm/loaders/STLLoader.js");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const { toCreasedNormals } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
      const el = mount.current;
      if (!el || disposed) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(el.clientWidth, el.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      el.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, el.clientWidth / el.clientHeight, 0.1, 1000);
      scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x1e1b4b, 1.2));
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(3, 6, 4); scene.add(key);
      const rim = new THREE.DirectionalLight(0x22d3ee, 1.2); rim.position.set(-4, 3, -4); scene.add(rim);
      const fill = new THREE.DirectionalLight(0xa78bfa, 0.9); fill.position.set(-4, 1, 3); scene.add(fill);

      // Grade no "chão", como uma mesa de impressão
      const grid = new THREE.GridHelper(4, 20, 0x3b3b66, 0x22223a);
      scene.add(grid);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 1.6;
      controls.enablePan = false;

      let geo: import("three").BufferGeometry;
      try {
        const buf = await (await fetch(url)).arrayBuffer();
        geo = new STLLoader().parse(buf);
      } catch {
        if (!disposed) setState("error");
        return;
      }
      if (disposed) return;
      // STL vem com Z para cima; three.js usa Y para cima
      geo.rotateX(-Math.PI / 2);
      // Normais "vincadas": superfícies curvas ficam lisas e quinas continuam definidas
      geo = toCreasedNormals(geo, Math.PI / 6);
      geo.computeBoundingBox();
      const bb = geo.boundingBox!, size = new THREE.Vector3();
      bb.getSize(size);
      const s = 2.2 / Math.max(size.x, size.y, size.z);
      geo.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -(bb.max.z + bb.min.z) / 2);
      geo.scale(s, s, s);
      const mat = new THREE.MeshStandardMaterial({ color: initialColor, roughness: 0.45, metalness: 0.08, flatShading: false });
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);

      const h = size.y * s;
      const reset = () => {
        const d = 3.2 + h * 0.9; // distância proporcional à altura do modelo
        camera.position.set(d * 0.75, Math.max(1.6, h * 0.95), d * 0.85);
        controls.target.set(0, h / 2, 0);
        controls.update();
      };
      reset();
      api.current = { setColor: (c) => mat.color.set(c), reset };
      setState("ready");

      let raf = 0;
      const loop = () => { controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(loop); };
      loop();
      const ro = new ResizeObserver(() => {
        camera.aspect = el.clientWidth / el.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(el.clientWidth, el.clientHeight);
      });
      ro.observe(el);
      // Pausa a rotação automática quando o usuário interage
      controls.addEventListener("start", () => (controls.autoRotate = false));

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        controls.dispose();
        geo.dispose();
        mat.dispose();
        renderer.dispose();
        renderer.domElement.remove();
      };
    })();
    return () => { disposed = true; cleanup(); };
  }, [url, autoRotate, initialColor]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div ref={mount} className="absolute inset-0 cursor-grab active:cursor-grabbing" aria-label="Visualizador 3D interativo" />
      {state === "loading" && <div className="absolute inset-0 grid place-items-center text-sm text-muted"><Loader2 className="size-6 animate-spin text-primary" /></div>}
      {state === "error" && <div className="absolute inset-0 grid place-items-center text-sm text-muted">Não foi possível carregar a prévia 3D.</div>}
      {showControls && state === "ready" && (
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex gap-1.5 rounded-full border border-white/10 bg-black/50 p-1.5 backdrop-blur">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={`Cor ${c}`} onClick={() => { setColor(c); api.current?.setColor(c); }} className={`size-5 rounded-full border-2 transition ${color === c ? "scale-110 border-white" : "border-transparent"}`} style={{ background: c }} />
            ))}
          </div>
          <button type="button" onClick={() => api.current?.reset()} className="grid size-8 place-items-center rounded-full border border-white/10 bg-black/50 backdrop-blur" aria-label="Recentralizar"><RotateCcw className="size-4" /></button>
        </div>
      )}
    </div>
  );
}
