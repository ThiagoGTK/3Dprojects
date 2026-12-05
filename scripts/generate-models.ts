/**
 * Gera os ATIVOS PÚBLICOS dos produtos de demonstração:
 *   - public/demo/models/<slug>.stl     -> prévia leve (baixa resolução) para o visualizador 3D
 *   - public/demo/images/<slug>-N.webp  -> 3 renderizações por produto (three.js + Chromium)
 *
 * Os arquivos completos (STL/3MF/OBJ em alta resolução) NÃO ficam públicos:
 * são criados pelo seed dentro do armazenamento privado.
 *
 * Uso: npm run assets:models   (requer Playwright + Chromium instalados)
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import sharp from "sharp";
import { builders, toPrintSpace, toSTL } from "./models/builders";
import { PRODUCTS } from "./models/catalog";

const ROOT = process.cwd();
const OUT_MODELS = path.join(ROOT, "public/demo/models");
const OUT_IMAGES = path.join(ROOT, "public/demo/images");
const TMP = fs.mkdtempSync(path.join(process.env.TMPDIR ?? "/tmp", "forja3d-"));
const only = process.argv[2]; // opcional: gerar só um slug

fs.mkdirSync(OUT_MODELS, { recursive: true });
fs.mkdirSync(OUT_IMAGES, { recursive: true });

// 1) Gera os STL (prévia pública + versão em alta para renderizar)
const list = PRODUCTS.filter((p) => !only || p.slug === only);
for (const p of list) {
  const full = builders[p.builder](1);
  const preview = builders[p.builder](0.35);
  fs.writeFileSync(path.join(OUT_MODELS, `${p.slug}.stl`), toSTL(toPrintSpace(preview, p.heightMm)));
  fs.writeFileSync(path.join(TMP, `${p.slug}.stl`), toSTL(full)); // Y para cima, para o render
  console.log("STL", p.slug);
}

// 2) Servidor HTTP mínimo para o Chromium carregar three.js e os STL
const HTML = `<!doctype html><html><head><style>
html,body{margin:0;width:1200px;height:900px;overflow:hidden;
background:radial-gradient(ellipse at 50% 35%,#2a2350 0%,#121225 45%,#07070d 100%)}
canvas{display:block}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
</head><body><script type="module">
import * as THREE from "three";
import { STLLoader } from "three/addons/loaders/STLLoader.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(1200, 900); renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
window.render = async (slug, color, views) => {
  const scene = new THREE.Scene();
  // Fundo em degradê radial (desenhado em um canvas 2D e usado como textura de fundo)
  const bg = document.createElement("canvas"); bg.width = 1200; bg.height = 900;
  const ctx = bg.getContext("2d"); const grd = ctx.createRadialGradient(600, 300, 50, 600, 420, 800);
  grd.addColorStop(0, "#2b2456"); grd.addColorStop(0.45, "#13132a"); grd.addColorStop(1, "#07070d");
  ctx.fillStyle = grd; ctx.fillRect(0, 0, 1200, 900);
  const tex = new THREE.CanvasTexture(bg); tex.colorSpace = THREE.SRGBColorSpace; scene.background = tex;
  const buf = await (await fetch("/stl/" + slug + ".stl")).arrayBuffer();
  let geo = new STLLoader().parse(buf);
  geo = toCreasedNormals(geo, Math.PI / 6);
  geo.computeBoundingBox();
  const bb = geo.boundingBox, size = new THREE.Vector3(); bb.getSize(size);
  const s = Math.min(2.7 / Math.max(size.x, size.z), 2.3 / size.y); // ocupa bem a mesa giratória
  geo.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -(bb.max.z + bb.min.z) / 2); geo.scale(s, s, s);
  const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.4, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
  const h = size.y * s;
  // "Mesa giratória" (turntable) escura com borda iluminada
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.75, 0.08, 96), new THREE.MeshStandardMaterial({ color: 0x0d0d1a, roughness: 0.85, metalness: 0.0 }));
  disk.position.y = -0.04; disk.receiveShadow = true; scene.add(disk);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.73, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.0; scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x1e1b4b, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 6, 4); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); key.shadow.bias = -0.0005; scene.add(key);
  const rimL = new THREE.DirectionalLight(0x22d3ee, 1.2); rimL.position.set(-4, 3, -4); scene.add(rimL);
  const fill = new THREE.DirectionalLight(0xa78bfa, 1.0); fill.position.set(-4, 1.5, 3); scene.add(fill);
  const cam = new THREE.PerspectiveCamera(32, 1200 / 900, 0.1, 100);
  const out = [];
  for (const [az, el, dist] of views) {
    const sphere = new THREE.Sphere(); geo.computeBoundingSphere(); sphere.copy(geo.boundingSphere);
    const r = dist * (sphere.radius / Math.sin((32 * Math.PI) / 360)) * 0.95 + 0.8;
    const a = az * Math.PI / 180, e = el * Math.PI / 180;
    const target = new THREE.Vector3(0, Math.max(h * 0.42, 0.25), 0);
    cam.position.set(Math.sin(a) * Math.cos(e) * r, target.y + Math.sin(e) * r, Math.cos(a) * Math.cos(e) * r);
    cam.lookAt(target);
    renderer.render(scene, cam);
    out.push(renderer.domElement.toDataURL("image/png"));
  }
  geo.dispose(); return out;
};
window.ready = true;
</script></body></html>`;

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url ?? "/");
  let file: string | null = null;
  if (url === "/") { res.setHeader("content-type", "text/html"); return res.end(HTML); }
  if (url.startsWith("/three/")) file = path.join(ROOT, "node_modules", url.slice(1));
  if (url.startsWith("/stl/")) file = path.join(TMP, path.basename(url));
  if (!file || !fs.existsSync(file)) { res.statusCode = 404; return res.end(); }
  res.setHeader("content-type", file.endsWith(".js") ? "text/javascript" : "application/octet-stream");
  fs.createReadStream(file).pipe(res);
});

async function main() {
  await new Promise<void>((r) => server.listen(4173, r));
  // Playwright: usa o pacote local ou o caminho em PLAYWRIGHT_MODULE (instalação global)
  const pw = await import(process.env.PLAYWRIGHT_MODULE ?? "playwright");
  const chromium = pw.chromium ?? pw.default.chromium;
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  page.on("console", (m: any) => m.type() === "error" && console.error("[browser]", m.text()));
  await page.goto("http://localhost:4173/");
  await page.waitForFunction("window.ready === true");
  // Três ângulos de câmera: [azimute, elevação, distância]
  const views = [[35, 22, 1.25], [-55, 12, 1.2], [150, 38, 1.3]];
  for (const p of list) {
    const shots: string[] = await page.evaluate(([slug, color, v]: any) => (window as any).render(slug, color, v), [p.slug, p.color, views] as const);
    for (let i = 0; i < shots.length; i++) {
      const png = Buffer.from(shots[i].split(",")[1], "base64");
      await sharp(png).webp({ quality: 82 }).toFile(path.join(OUT_IMAGES, `${p.slug}-${i + 1}.webp`));
    }
    console.log("IMG", p.slug);
  }
  await browser.close();
  server.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
main().catch((e) => { console.error(e); process.exit(1); });
