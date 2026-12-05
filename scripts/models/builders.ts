/**
 * Biblioteca de geometrias procedurais usada para gerar os MODELOS 3D DE DEMONSTRAÇÃO.
 *
 * Cada função devolve uma BufferGeometry do three.js (eixo Y para cima).
 * Os modelos são gerados de verdade (não são imagens falsas): o mesmo resultado vira
 * arquivo STL/OBJ/3MF baixável e também as renderizações exibidas na loja.
 *
 * `q` = fator de qualidade (1 = resolução cheia; 0.35 = prévia leve para o visualizador web).
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type G = THREE.BufferGeometry;
const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const seg = (n: number, q: number, min = 6) => Math.max(min, Math.round(n * q));

/** Gerador pseudoaleatório determinístico (mesma semente = mesmo modelo sempre). */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deixa a geometria "não indexada" e só com posições, para poder mesclar tudo. */
function prep(g: G): G {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== "position") n.deleteAttribute(k);
  return n;
}

/** Junta várias peças em uma única malha. */
export function merge(parts: G[]): G {
  const g = mergeGeometries(parts.map(prep), false)!;
  g.computeVertexNormals();
  return g;
}

/** Aplica posição/rotação/escala a uma geometria (atalho). */
function place(g: G, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]): G {
  const m = new THREE.Matrix4().compose(V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V3(...s));
  return g.applyMatrix4(m);
}

const box = (w: number, h: number, d: number, p?: [number, number, number], r?: [number, number, number]) =>
  place(new THREE.BoxGeometry(w, h, d), p, r);
const cyl = (rt: number, rb: number, h: number, n: number, p?: [number, number, number], r?: [number, number, number]) =>
  place(new THREE.CylinderGeometry(rt, rb, h, n), p, r);
const sph = (rad: number, n: number, p?: [number, number, number], s?: [number, number, number]) =>
  place(new THREE.SphereGeometry(rad, n, Math.max(4, Math.round(n * 0.66))), p, [0, 0, 0], s);

/** Extrusão de um contorno 2D (com furos) e deita a peça no "chão" (plano XZ). */
function extrude(shape: THREE.Shape, depth: number, q: number, flat = true, bevel = 0): G {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    curveSegments: seg(24, q, 4),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  if (flat) g.rotateX(-Math.PI / 2);
  return g;
}

function circlePath(cx: number, cy: number, r: number, cw = true) {
  const p = new THREE.Path();
  p.absarc(cx, cy, r, 0, Math.PI * 2, cw);
  return p;
}
function polyShape(pts: [number, number][]) {
  return new THREE.Shape(pts.map(([x, y]) => V2(x, y)));
}
function regularPoly(n: number, r: number, rot = 0, cx = 0, cy = 0): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as [number, number];
  });
}
function hexPath(cx: number, cy: number, r: number) {
  const pts = regularPoly(6, r, Math.PI / 6, cx, cy).reverse();
  return new THREE.Path(pts.map(([x, y]) => V2(x, y)));
}

/**
 * "Loft": liga anéis (contornos fechados) consecutivos com faces e fecha a base e o topo.
 * Com `inner`, cria uma peça OCA (copo/vaso) com parede, borda e fundo.
 */
function loft(outer: THREE.Vector3[][], inner?: THREE.Vector3[][]): G {
  const pos: number[] = [];
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const wall = (rings: THREE.Vector3[][], flip: boolean) => {
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1], n = A.length;
      for (let j = 0; j < n; j++) {
        const a = A[j], b = A[(j + 1) % n], c = B[(j + 1) % n], d = B[j];
        if (flip) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); }
      }
    }
  };
  const cap = (ring: THREE.Vector3[], up: boolean) => {
    const c = ring.reduce((s, v) => s.add(v), V3(0, 0, 0)).divideScalar(ring.length);
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j], b = ring[(j + 1) % ring.length];
      if (up) tri(c, b, a); else tri(c, a, b);
    }
  };
  wall(outer, true);
  cap(outer[0], false);
  if (inner) {
    wall(inner, false);
    cap(inner[0], true);
    // borda (liga o último anel externo ao último anel interno)
    wall([outer[outer.length - 1], inner[inner.length - 1]], true);
  } else cap(outer[outer.length - 1], true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** Anel com n pontos, raio r, altura y e rotação `twist`. `shape` deforma o raio por ângulo. */
function ring(n: number, r: number, y: number, twist = 0, shape?: (a: number) => number) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + twist;
    const rr = r * (shape ? shape(a - twist) : 1);
    return V3(Math.cos(a) * rr, y, Math.sin(a) * rr);
  });
}

/** Contorno de engrenagem com N dentes (raio de raiz e de topo). */
function gearShape(teeth: number, rRoot: number, rTip: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * Math.PI * 2, step = (Math.PI * 2) / teeth;
    pts.push([Math.cos(a0) * rRoot, Math.sin(a0) * rRoot]);
    pts.push([Math.cos(a0 + step * 0.2) * rTip, Math.sin(a0 + step * 0.2) * rTip]);
    pts.push([Math.cos(a0 + step * 0.45) * rTip, Math.sin(a0 + step * 0.45) * rTip]);
    pts.push([Math.cos(a0 + step * 0.65) * rRoot, Math.sin(a0 + step * 0.65) * rRoot]);
  }
  return polyShape(pts);
}

/* ============================ MODELOS ============================ */

export const builders: Record<string, (q: number) => G> = {
  /* ---------- Personagens ---------- */
  robot: (q) => {
    const n = seg(24, q);
    return merge([
      box(1, 1.1, 0.7, [0, 1.55, 0]), // tronco
      box(1.15, 0.25, 0.8, [0, 2.15, 0]), // ombreira
      box(0.7, 0.55, 0.6, [0, 2.6, 0]), // cabeça
      box(0.55, 0.14, 0.1, [0, 2.65, 0.31]), // visor
      cyl(0.03, 0.03, 0.35, 8, [0.2, 3.0, 0]),
      sph(0.07, n, [0.2, 3.2, 0]),
      sph(0.24, n, [0.72, 2.1, 0]), sph(0.24, n, [-0.72, 2.1, 0]), // ombros
      box(0.3, 0.9, 0.35, [0.78, 1.5, 0]), box(0.3, 0.9, 0.35, [-0.78, 1.5, 0]), // braços
      box(0.4, 0.3, 0.45, [0.78, 0.95, 0.05]), box(0.4, 0.3, 0.45, [-0.78, 0.95, 0.05]), // mãos
      box(0.9, 0.25, 0.6, [0, 0.95, 0]), // cintura
      box(0.36, 0.85, 0.42, [0.25, 0.45, 0]), box(0.36, 0.85, 0.42, [-0.25, 0.45, 0]), // pernas
      box(0.46, 0.18, 0.62, [0.25, 0.09, 0.07]), box(0.46, 0.18, 0.62, [-0.25, 0.09, 0.07]), // pés
      cyl(0.18, 0.18, 0.12, n, [0, 1.6, 0.38], [Math.PI / 2, 0, 0]), // reator no peito
    ]);
  },
  astronaut: (q) => {
    const n = seg(32, q);
    return merge([
      sph(0.55, n, [0, 2.15, 0]), // capacete
      sph(0.42, n, [0, 2.15, 0.2], [1, 0.8, 0.7]), // visor
      place(new THREE.TorusGeometry(0.4, 0.08, 8, n), [0, 1.68, 0], [Math.PI / 2, 0, 0]),
      place(new THREE.CapsuleGeometry(0.5, 0.45, 6, n), [0, 1.15, 0]), // corpo
      box(0.75, 0.8, 0.35, [0, 1.25, -0.52]), // mochila
      place(new THREE.CapsuleGeometry(0.16, 0.55, 4, n), [0.62, 1.15, 0.05], [0, 0, 0.35]),
      place(new THREE.CapsuleGeometry(0.16, 0.55, 4, n), [-0.62, 1.15, 0.05], [0, 0, -0.35]),
      place(new THREE.CapsuleGeometry(0.2, 0.35, 4, n), [0.24, 0.35, 0]),
      place(new THREE.CapsuleGeometry(0.2, 0.35, 4, n), [-0.24, 0.35, 0]),
      box(0.3, 0.12, 0.2, [0, 1.25, 0.47]), // painel do peito
      cyl(0.95, 1, 0.12, n, [0, 0.06, 0]), // base
    ]);
  },
  golem: () => {
    const r = rng(7);
    const rock = (rad: number, p: [number, number, number], s: [number, number, number]) =>
      place(new THREE.IcosahedronGeometry(rad, 0), p, [r() * 3, r() * 3, r() * 3], s);
    return merge([
      rock(0.8, [0, 1.5, 0], [1.2, 1, 0.9]),
      rock(0.42, [0, 2.45, 0.1], [1, 0.9, 1]),
      rock(0.38, [0.95, 1.9, 0], [1, 1, 1]), rock(0.38, [-0.95, 1.9, 0], [1, 1, 1]),
      rock(0.36, [1.1, 1.2, 0.1], [0.9, 1.4, 0.9]), rock(0.36, [-1.1, 1.2, 0.1], [0.9, 1.4, 0.9]),
      rock(0.45, [1.15, 0.6, 0.2], [1, 0.9, 1]), rock(0.45, [-1.15, 0.6, 0.2], [1, 0.9, 1]),
      rock(0.38, [0.42, 0.5, 0], [1, 1.4, 1]), rock(0.38, [-0.42, 0.5, 0], [1, 1.4, 1]),
      cyl(1.3, 1.4, 0.15, 7, [0, 0.07, 0]),
    ]);
  },

  /* ---------- Anime / mangá ---------- */
  shuriken: (q) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, r = i % 2 === 0 ? 1 : 0.38;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    const s = polyShape(pts);
    s.holes.push(circlePath(0, 0, 0.16));
    return merge([extrude(s, 0.08, q, true, 0.02)]);
  },
  kunai: (q) => {
    const n = seg(20, q);
    const blade = polyShape([[0, 1.6], [0.32, 0.55], [0.12, 0], [-0.12, 0], [-0.32, 0.55]]);
    const g = new THREE.ExtrudeGeometry(blade, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 });
    g.translate(0, 0, -0.03);
    return merge([
      g,
      cyl(0.08, 0.08, 1.0, n, [0, -0.5, 0]),
      ...Array.from({ length: 6 }, (_, i) => cyl(0.095, 0.095, 0.06, n, [0, -0.1 - i * 0.16, 0])),
      place(new THREE.TorusGeometry(0.2, 0.05, 8, n), [0, -1.2, 0]),
    ]).rotateZ(-Math.PI / 2).rotateY(0.3).translate(0, 0.25, 0);
  },
  katanaStand: (q) => {
    const n = seg(20, q);
    const upright = polyShape([[-0.35, 0], [0.35, 0], [0.3, 1.2], [0.12, 1.2], [0.1, 1.0], [-0.1, 1.0], [-0.12, 1.2], [-0.3, 1.2]]);
    const up = (x: number) => { const g = new THREE.ExtrudeGeometry(upright, { depth: 0.18, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x, 0.15, 0.0); return g; };
    return merge([
      box(3.2, 0.15, 0.8, [0, 0.075, 0]),
      up(-1.1), up(1.1),
      // katana apoiada
      box(3.0, 0.07, 0.03, [0.25, 1.13, 0.0]),
      cyl(0.16, 0.16, 0.04, n, [-1.3, 1.13, 0], [0, 0, Math.PI / 2]), // tsuba (guarda)
      cyl(0.05, 0.05, 0.9, n, [-1.8, 1.13, 0], [0, 0, Math.PI / 2]), // cabo
    ]);
  },

  /* ---------- Decoração / Vasos ---------- */
  twistVase: (q) => {
    const rings = seg(60, q, 12), n = seg(9 * 8, q, 36);
    const prof = (t: number) => 0.55 + 0.35 * Math.sin(t * Math.PI * 0.9 + 0.3) + 0.1 * t;
    const star = (a: number) => 1 + 0.12 * Math.cos(a * 9);
    const outer = Array.from({ length: rings + 1 }, (_, i) => { const t = i / rings; return ring(n, prof(t), t * 2.4, t * 1.6, star); });
    const inner = Array.from({ length: rings }, (_, i) => { const t = (i + 1) / rings; return ring(n, prof(t) - 0.06, 0.08 + (t * 2.4 - 0.08) * (i / (rings - 1)), t * 1.6, star); });
    return loft(outer, inner);
  },
  moon: (q) => {
    const g = new THREE.SphereGeometry(1, seg(160, q, 24), seg(110, q, 16));
    const r = rng(42);
    const craters = Array.from({ length: 40 }, () => ({ c: V3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(), s: 0.08 + r() * 0.3, d: 0.02 + r() * 0.05 }));
    const p = g.attributes.position as THREE.BufferAttribute, v = V3(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      let h = 0;
      for (const k of craters) {
        const d = v.distanceTo(k.c) / k.s;
        if (d < 1) h -= k.d * (1 - d * d);
        else if (d < 1.3) h += k.d * 0.4 * (1 - (d - 1) / 0.3);
      }
      v.multiplyScalar(1 + h);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    return merge([g.translate(0, 1.15, 0), cyl(0.35, 0.5, 0.2, seg(32, q), [0, 0.1, 0])]);
  },
  geodesicLamp: (q) => {
    const ico = new THREE.IcosahedronGeometry(1.2, 1).toNonIndexed();
    const p = ico.attributes.position as THREE.BufferAttribute;
    const verts: THREE.Vector3[] = [], edges = new Map<string, [THREE.Vector3, THREE.Vector3]>();
    const key = (v: THREE.Vector3) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
    for (let i = 0; i < p.count; i += 3) {
      const tri = [0, 1, 2].map((k) => V3(0, 0, 0).fromBufferAttribute(p, i + k));
      tri.forEach((v) => { if (!verts.some((w) => w.distanceTo(v) < 1e-3)) verts.push(v); });
      for (let k = 0; k < 3; k++) {
        const a = tri[k], b = tri[(k + 1) % 3], id = [key(a), key(b)].sort().join("|");
        edges.set(id, [a, b]);
      }
    }
    const parts: G[] = [];
    const n = seg(10, q, 6);
    for (const [a, b] of edges.values()) {
      const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5);
      const c = new THREE.CylinderGeometry(0.035, 0.035, len, n);
      c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()));
      parts.push(c.translate(mid.x, mid.y, mid.z));
    }
    for (const v of verts) parts.push(sph(0.06, n, [v.x, v.y, v.z]));
    return merge([...parts.map((g) => g.translate(0, 1.35, 0)), cyl(0.5, 0.6, 0.2, seg(32, q), [0, 0.1, 0]), cyl(0.06, 0.06, 0.35, 12, [0, 0.3, 0])]);
  },
  knot: (q) => merge([new THREE.TorusKnotGeometry(0.85, 0.28, seg(300, q, 60), seg(32, q, 8), 2, 3).rotateX(Math.PI / 2).translate(0, 1.4, 0), cyl(0.6, 0.7, 0.18, seg(40, q), [0, 0.09, 0]), cyl(0.12, 0.12, 0.6, 16, [0, 0.4, 0])]),
  facetVase: () => {
    const r = rng(11), n = 7, rows = 7;
    const prof = (t: number) => 0.6 + 0.4 * Math.sin(t * Math.PI) - 0.15 * t;
    const jit = Array.from({ length: rows + 1 }, () => r() * 0.4);
    const outer = Array.from({ length: rows + 1 }, (_, i) => ring(n, prof(i / rows), (i / rows) * 2.2, jit[i]));
    const inner = Array.from({ length: rows }, (_, i) => { const t = (i + 1) / rows; return ring(n, prof(t) - 0.07, 0.1 + (t * 2.2 - 0.1) * (i / (rows - 1)), jit[i + 1]); });
    return loft(outer, inner);
  },
  spiral: (q) => {
    // Curva espiral ascendente amostrada em pontos e suavizada (Catmull-Rom)
    const pts = Array.from({ length: 200 }, (_, i) => { const t = i / 199; const a = t * Math.PI * 6; const r = 1.1 * (1 - t * 0.8); return V3(Math.cos(a) * r, 0.3 + t * 2.4, Math.sin(a) * r); });
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, seg(400, q, 80), 0.12, seg(16, q, 6), false);
    const end = curve.getPoint(1), start = curve.getPoint(0);
    return merge([tube, sph(0.12, 16, [end.x, end.y, end.z]), sph(0.12, 16, [start.x, start.y, start.z]), cyl(0.04, 0.04, 0.3, 8, [start.x, 0.15, start.z]), cyl(1.3, 1.35, 0.12, seg(48, q), [0, 0.06, 0])]);
  },

  /* ---------- Organizadores ---------- */
  hexOrganizer: (q) => {
    const parts: G[] = [];
    const R = 0.5, h = Math.sqrt(3) * R;
    const cells: [number, number, number][] = [[0, 0, 1.4], [1.5 * R, h / 2, 1.0], [1.5 * R, -h / 2, 1.7], [-1.5 * R, h / 2, 1.2], [-1.5 * R, -h / 2, 0.8], [0, h, 0.9], [0, -h, 1.2]];
    for (const [x, y, height] of cells) {
      const s = polyShape(regularPoly(6, R, 0, x, y));
      s.holes.push(new THREE.Path(regularPoly(6, R - 0.06, 0, x, y).reverse().map(([a, b]) => V2(a, b))));
      parts.push(extrude(s, height, q));
      parts.push(extrude(polyShape(regularPoly(6, R, 0, x, y)), 0.06, q));
    }
    return merge(parts);
  },
  penHolder: (q) => {
    const rings = seg(30, q, 8);
    const outer = Array.from({ length: rings + 1 }, (_, i) => ring(6, 0.6, (i / rings) * 1.8, (i / rings) * 1.2));
    const inner = Array.from({ length: rings }, (_, i) => { const t = (i + 1) / rings; return ring(6, 0.52, 0.1 + (t * 1.8 - 0.1) * (i / (rings - 1)), t * 1.2); });
    return loft(outer, inner);
  },
  drawerBox: (q) => {
    const knob = (y: number) => sph(0.07, seg(16, q), [0, y, 0.82]);
    return merge([
      box(2, 0.08, 1.6, [0, 0.04, 0]), box(2, 0.08, 1.6, [0, 1.56, 0]),
      box(0.08, 1.6, 1.6, [-0.96, 0.8, 0]), box(0.08, 1.6, 1.6, [0.96, 0.8, 0]), box(2, 1.6, 0.08, [0, 0.8, -0.76]),
      box(1.8, 0.66, 0.06, [0, 0.43, 0.78]), box(1.8, 0.66, 0.06, [0, 1.15, 0.78]),
      knob(0.43), knob(1.15),
      box(0.5, 0.3, 0.5, [-0.5, 1.75, 0]), box(0.4, 0.4, 0.4, [0.4, 1.8, 0.1]),
    ]);
  },

  /* ---------- Acessórios ---------- */
  phoneStand: (q) => {
    const prof = polyShape([[0, 0], [1.6, 0], [1.6, 0.12], [0.55, 0.12], [0.55, 0.4], [0.42, 0.4], [0.42, 0.18], [0.3, 0.2], [1.1, 1.9], [0.95, 1.98], [0.05, 0.25], [0, 0.12]]);
    const g = new THREE.ExtrudeGeometry(prof, { depth: 1.2, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: seg(8, q, 2) });
    return merge([g.translate(-0.8, 0, -0.6).rotateY(Math.PI / 2)]);
  },
  keychain: (q) => {
    const s = polyShape(regularPoly(6, 1, Math.PI / 6));
    s.holes.push(circlePath(0, 0.68, 0.14));
    const inner = polyShape(regularPoly(6, 0.55, Math.PI / 6, 0, -0.1));
    inner.holes.push(hexPath(0, -0.1, 0.4));
    return merge([extrude(s, 0.12, q, true, 0.03), extrude(inner, 0.08, q).translate(0, 0.15, 0)]);
  },
  headphoneStand: (q) => {
    const n = seg(40, q);
    return merge([
      cyl(0.75, 0.8, 0.15, n, [0, 0.075, 0]),
      cyl(0.09, 0.12, 2.1, n, [0, 1.15, 0]),
      place(new THREE.TorusGeometry(0.55, 0.09, 12, n, Math.PI), [0, 2.1, 0], [0, Math.PI / 2, 0]),
      box(0.25, 0.08, 0.5, [0, 2.6, 0]),
    ]);
  },

  /* ---------- Ferramentas ---------- */
  wrench: (q) => {
    const s = new THREE.Shape();
    s.moveTo(-1.4, -0.14); s.lineTo(1.4, -0.14); s.absarc(1.75, 0, 0.42, Math.PI + 0.35, Math.PI - 0.35, false);
    s.lineTo(-1.4, 0.14); s.absarc(-1.75, 0, 0.36, 0.38, -0.38, false); s.lineTo(-1.4, -0.14);
    s.holes.push(hexPath(1.75, 0, 0.22), hexPath(-1.75, 0, 0.17));
    return merge([extrude(s, 0.12, q, true, 0.02)]);
  },
  drillOrganizer: (q) => {
    const s = polyShape([[-1.6, -0.5], [1.6, -0.5], [1.6, 0.5], [-1.6, 0.5]]);
    for (let i = 0; i < 9; i++) s.holes.push(circlePath(-1.35 + i * 0.34, 0, 0.04 + i * 0.012));
    return merge([extrude(s, 0.6, q).translate(0, 0.15, 0), box(3.4, 0.15, 1.2, [0, 0.075, 0]), box(3.2, 0.5, 0.06, [0, 0.4, -0.65])]);
  },
  square: (q) => {
    const s = polyShape([[0, 0], [2.4, 0], [2.4, 0.4], [0.4, 0.4], [0.4, 2.4], [0, 2.4]]);
    for (let i = 0; i < 4; i++) { s.holes.push(circlePath(0.8 + i * 0.45, 0.2, 0.06)); s.holes.push(circlePath(0.2, 0.8 + i * 0.45, 0.06)); }
    return merge([extrude(s, 0.12, q).translate(-1.2, 0, 1.2), box(0.2, 0.3, 2.4, [-1.3, 0.15, 0]).translate(0, 0, 0)]);
  },

  /* ---------- Miniaturas e RPG ---------- */
  d20: () => merge([new THREE.IcosahedronGeometry(1.1, 0).translate(0, 1.0, 0)]),
  diceTower: (q) => {
    const parts: G[] = [
      box(1.4, 2.6, 0.08, [0, 1.3, -0.66]), box(1.4, 2.6, 0.08, [0, 1.3, 0.66]),
      box(0.08, 2.6, 1.4, [-0.66, 1.3, 0]), box(0.08, 1.9, 1.4, [0.66, 1.65, 0]),
      box(1.2, 0.06, 1.2, [0, 1.8, 0], [0, 0, 0.5]), box(1.2, 0.06, 1.2, [0, 1.1, 0], [0, 0, -0.5]),
      box(1.6, 0.08, 1.6, [0.9, 0.04, 0]), box(1.6, 0.3, 0.08, [1.1, 0.15, 0.76]), box(1.6, 0.3, 0.08, [1.1, 0.15, -0.76]), box(0.08, 0.3, 1.6, [1.9, 0.15, 0]),
    ];
    for (let i = 0; i < 4; i++) for (const [x, z] of [[-0.6 + i * 0.4, -0.68], [-0.6 + i * 0.4, 0.68], [-0.68, -0.6 + i * 0.4], [0.68, -0.6 + i * 0.4]]) parts.push(box(0.2, 0.22, 0.12, [x, 2.7, z]));
    parts.push(cyl(0.25, 0.25, 0.9, seg(16, q), [0.82, 2.75, 0.82]), cyl(0, 0.34, 0.5, seg(16, q), [0.82, 3.45, 0.82]));
    return merge(parts);
  },
  pillar: (q) => {
    const pts = [V2(0, 0), V2(0.62, 0), V2(0.62, 0.1), V2(0.5, 0.18), V2(0.42, 0.3), V2(0.4, 2.2), V2(0.48, 2.3), V2(0.55, 2.42), V2(0.55, 2.5), V2(0, 2.5)];
    return merge([new THREE.LatheGeometry(pts, seg(14, q, 8)).translate(0, 0.2, 0), box(1.4, 0.2, 1.4, [0, 0.1, 0]), box(1.3, 0.18, 1.3, [0, 2.79, 0]), box(0.4, 0.25, 0.3, [0.9, 0.12, 0.3], [0, 0.6, 0.2])]);
  },

  /* ---------- Brinquedos ---------- */
  top: (q) => merge([new THREE.LatheGeometry([V2(0, 0), V2(0.15, 0.2), V2(0.9, 0.75), V2(1, 0.9), V2(0.9, 1.05), V2(0.35, 1.2), V2(0.12, 1.25), V2(0.12, 1.9), V2(0, 1.92)], seg(64, q))]),
  raceCar: (q) => {
    const prof = polyShape([[-1.6, 0.2], [1.7, 0.2], [1.7, 0.45], [0.6, 0.55], [0.2, 0.85], [-0.6, 0.85], [-1.0, 0.6], [-1.6, 0.6]]);
    const body = new THREE.ExtrudeGeometry(prof, { depth: 1.1, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 }).translate(0, 0.08, -0.55);
    const n = seg(28, q);
    const wheel = (x: number, z: number) => cyl(0.32, 0.32, 0.25, n, [x, 0.32, z], [Math.PI / 2, 0, 0]);
    return merge([body, wheel(1.05, 0.65), wheel(1.05, -0.65), wheel(-1.05, 0.65), wheel(-1.05, -0.65), box(0.5, 0.06, 1.4, [-1.55, 1.0, 0]), box(0.1, 0.35, 0.08, [-1.5, 0.8, 0.4]), box(0.1, 0.35, 0.08, [-1.5, 0.8, -0.4])]);
  },
  spinner: (q) => {
    const n = seg(180, q, 60), pts: [number, number][] = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const r = 0.55 + 0.6 * Math.pow(Math.max(0, Math.cos(1.5 * a)) ** 2, 0.6); pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const s = polyShape(pts);
    s.holes.push(circlePath(0, 0, 0.26));
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 * 1; s.holes.push(circlePath(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.24)); }
    return merge([extrude(s, 0.22, q, true, 0.03), cyl(0.2, 0.2, 0.36, seg(24, q), [0, 0.13, 0])]);
  },

  /* ---------- Utilidades domésticas ---------- */
  coasters: (q) => {
    const parts: G[] = [];
    for (const [x, z] of [[-0.95, -0.55], [0.95, -0.55], [0, 1.0]]) {
      parts.push(extrude(polyShape(regularPoly(6, 0.9, 0, x, -z)), 0.08, q, true, 0.02));
      for (const r of [0.75, 0.55, 0.35]) { const s = polyShape(regularPoly(6, r, 0, x, -z)); s.holes.push(new THREE.Path(regularPoly(6, r - 0.06, 0, x, -z).reverse().map(([a, b]) => V2(a, b)))); parts.push(extrude(s, 0.05, q).translate(0, 0.1, 0)); }
    }
    return merge(parts);
  },
  wallHook: (q) => {
    const hook = new THREE.Shape([V2(0, 0), V2(0.16, 0), V2(0.16, 2.0), V2(0, 2.0)]);
    const curve = new THREE.Shape(); curve.moveTo(0.16, 0.0); curve.absarc(0.6, 0.0, 0.44, Math.PI, 0, false); curve.lineTo(1.2, 0.45); curve.lineTo(1.04, 0.45); curve.absarc(0.6, 0.0, 0.28, 0, Math.PI, true);
    const plate = polyShape([[-0.4, 0], [0.4, 0], [0.4, 2.2], [-0.4, 2.2]]);
    plate.holes.push(circlePath(0, 0.4, 0.07), circlePath(0, 1.8, 0.07));
    return merge([
      new THREE.ExtrudeGeometry(plate, { depth: 0.12, bevelEnabled: false, curveSegments: seg(16, q) }).translate(0, 0, -0.12),
      new THREE.ExtrudeGeometry(curve, { depth: 0.4, bevelEnabled: false, curveSegments: seg(24, q) }).rotateY(-Math.PI / 2).translate(0.2, 0.4, 0),
      new THREE.ExtrudeGeometry(hook, { depth: 0.4, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.2, -0.1, 0).scale(1, 0.4, 1),
    ]).translate(0, 0.1, 0);
  },
  toothbrush: (q) => {
    const n = seg(64, q, 16), rings = 2;
    const outer = Array.from({ length: rings + 1 }, (_, i) => ring(n, 0.55, (i / rings) * 1.5));
    const inner = Array.from({ length: rings }, (_, i) => ring(n, 0.48, 0.1 + i * 1.4));
    const lid = polyShape(regularPoly(n, 0.6, 0));
    for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; lid.holes.push(circlePath(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1)); }
    lid.holes.push(circlePath(0, 0, 0.08));
    return merge([loft(outer, inner), extrude(lid, 0.08, q).translate(0, 1.5, 0)]);
  },

  /* ---------- Peças funcionais ---------- */
  gear: (q) => {
    const s = gearShape(32, 1.0, 1.12);
    s.holes.push(circlePath(0, 0, 0.16));
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; s.holes.push(circlePath(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0.18)); }
    const hub = polyShape(regularPoly(seg(48, q, 16), 0.32)); hub.holes.push(circlePath(0, 0, 0.16));
    return merge([extrude(s, 0.22, q), extrude(hub, 0.25, q).translate(0, 0.22, 0)]);
  },
  pulley: (q) => {
    const s = gearShape(20, 0.6, 0.66); s.holes.push(circlePath(0, 0, 0.13));
    const fl = polyShape(regularPoly(seg(48, q, 16), 0.82)); fl.holes.push(circlePath(0, 0, 0.13));
    const hub = polyShape(regularPoly(seg(48, q, 16), 0.5)); hub.holes.push(circlePath(0, 0, 0.13));
    return merge([extrude(fl, 0.06, q), extrude(s, 0.4, q).translate(0, 0.06, 0), extrude(fl, 0.06, q).translate(0, 0.46, 0), extrude(hub, 0.45, q).translate(0, 0.52, 0), cyl(0.06, 0.06, 0.25, 8, [0.45, 0.75, 0], [0, 0, Math.PI / 2])]);
  },
  bracket: (q) => {
    const plate = (w: number, h: number) => { const s = polyShape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]]); s.holes.push(circlePath(-w / 4, h * 0.6, 0.1), circlePath(w / 4, h * 0.6, 0.1)); return s; };
    const gusset = polyShape([[0, 0], [1.2, 0], [0, 1.2]]);
    return merge([
      extrude(plate(1.6, 1.6), 0.15, q).translate(0, 0, 0.8).rotateY(0),
      new THREE.ExtrudeGeometry(plate(1.6, 1.6), { depth: 0.15, bevelEnabled: false, curveSegments: seg(16, q) }).translate(0, 0, -0.8),
      new THREE.ExtrudeGeometry(gusset, { depth: 0.12, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.06, 0, -0.65),
    ]);
  },

  /* ---------- Outros ---------- */
  calibCube: () => {
    const s = polyShape([[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]]);
    return merge([new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1 }).rotateX(-Math.PI / 2).translate(0, 0.1, 0), box(0.5, 0.06, 0.12, [0, 1.0, 1.02]), box(0.12, 0.5, 0.06, [-0.3, 1.0, 1.0])]);
  },
  tempTower: (q) => {
    const parts: G[] = [box(2.4, 0.12, 1.2, [0, 0.06, 0])];
    for (let i = 0; i < 7; i++) {
      const y = 0.12 + i * 0.4;
      parts.push(box(1.6, 0.36, 0.9, [-0.2, y + 0.18, 0]));
      const ov = new THREE.ExtrudeGeometry(polyShape([[0, 0], [0.5, 0.36], [0, 0.36]]), { depth: 0.9, bevelEnabled: false }).translate(0.6, y, -0.45);
      parts.push(ov, cyl(0.05, 0.12, 0.36, seg(16, q), [-0.75, y + 0.18 + 0.0, 0.55]));
    }
    return merge(parts);
  },
  namePlate: () => {
    const s = polyShape([[-1.6, 0], [1.6, 0], [1.6, 0.8], [-1.6, 0.8]]);
    const face = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }).rotateX(-0.35).translate(0, 0.12, 0.1);
    const base = new THREE.ExtrudeGeometry(polyShape([[0, 0], [0.7, 0], [0, 0.85]]), { depth: 3.2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(1.6, 0, -0.2);
    return merge([face, base, box(2.4, 0.08, 0.04, [0, 0.55, 0.26], [-0.35, 0, 0])]);
  },
};

/* ============================ EXPORTADORES ============================ */

/** Converte a geometria para Z para cima e escala para milímetros (padrão dos fatiadores). */
export function toPrintSpace(g: G, heightMm: number): G {
  const out = g.clone();
  out.computeBoundingBox();
  const bb = out.boundingBox!;
  const h = bb.max.y - bb.min.y || 1;
  const s = heightMm / h;
  out.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -(bb.max.z + bb.min.z) / 2);
  out.scale(s, s, s);
  out.rotateX(Math.PI / 2); // Y-up -> Z-up
  return out;
}

/** Dimensões (L x P x A) em milímetros de uma geometria já em espaço de impressão. */
export function dimensionsMm(g: G) {
  g.computeBoundingBox();
  const b = g.boundingBox!;
  const f = (n: number) => Math.round(n);
  return `${f(b.max.x - b.min.x)} x ${f(b.max.y - b.min.y)} x ${f(b.max.z - b.min.z)} mm`;
}

/** STL binário: cabeçalho de 80 bytes + nº de triângulos + 50 bytes por triângulo. */
export function toSTL(g: G): Buffer {
  const p = (g.index ? g.toNonIndexed() : g).attributes.position as THREE.BufferAttribute;
  const tris = p.count / 3;
  const buf = Buffer.alloc(84 + tris * 50);
  buf.write("Forja3D binary STL", 0);
  buf.writeUInt32LE(tris, 80);
  const a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0), nrm = V3(0, 0, 0);
  for (let i = 0; i < tris; i++) {
    a.fromBufferAttribute(p, i * 3); b.fromBufferAttribute(p, i * 3 + 1); c.fromBufferAttribute(p, i * 3 + 2);
    nrm.subVectors(c, b).cross(V3(0, 0, 0).subVectors(a, b)).normalize();
    let o = 84 + i * 50;
    for (const v of [nrm, a, b, c]) { buf.writeFloatLE(v.x, o); buf.writeFloatLE(v.y, o + 4); buf.writeFloatLE(v.z, o + 8); o += 12; }
  }
  return buf;
}

/** OBJ em texto: lista de vértices (v) e faces (f). */
export function toOBJ(g: G, name: string): Buffer {
  const p = (g.index ? g.toNonIndexed() : g).attributes.position as THREE.BufferAttribute;
  const lines = [`# Forja3D - ${name}`, `o ${name}`];
  for (let i = 0; i < p.count; i++) lines.push(`v ${p.getX(i).toFixed(4)} ${p.getY(i).toFixed(4)} ${p.getZ(i).toFixed(4)}`);
  for (let i = 0; i < p.count; i += 3) lines.push(`f ${i + 1} ${i + 2} ${i + 3}`);
  return Buffer.from(lines.join("\n"));
}

/** 3MF = arquivo ZIP com XML (formato moderno usado por Bambu Studio, PrusaSlicer, Cura). */
export async function to3MF(g: G, name: string): Promise<Buffer> {
  const { zipSync, strToU8 } = await import("fflate");
  const p = (g.index ? g.toNonIndexed() : g).attributes.position as THREE.BufferAttribute;
  const v: string[] = [], t: string[] = [];
  for (let i = 0; i < p.count; i++) v.push(`<vertex x="${p.getX(i).toFixed(4)}" y="${p.getY(i).toFixed(4)}" z="${p.getZ(i).toFixed(4)}"/>`);
  for (let i = 0; i < p.count; i += 3) t.push(`<triangle v1="${i}" v2="${i + 1}" v3="${i + 2}"/>`);
  const model = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">
<metadata name="Title">${name}</metadata><metadata name="Designer">Forja3D</metadata>
<resources><object id="1" type="model"><mesh><vertices>${v.join("")}</vertices><triangles>${t.join("")}</triangles></mesh></object></resources>
<build><item objectid="1"/></build></model>`;
  const files = {
    "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>`),
    "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>`),
    "3D/3dmodel.model": strToU8(model),
  };
  return Buffer.from(zipSync(files, { level: 6 }));
}
