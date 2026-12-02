// One-off dev script (not part of the app build). Renders a few Kenney "City Kit Commercial" (CC0) GLB buildings
// to transparent WebP sprites with the repo's own three.js, at the 3D map's three-quarter angle.
/* global window */
// Usage: node scripts/kenney-sprites/render.mjs <unzipped-kit-dir> [outDir]
// The kit is downloaded by hand from https://kenney.nl/assets/city-kit-commercial (CC0, see License.txt).
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { chromium } from 'playwright';
import sharp from 'sharp';

const kit = resolve(process.argv[2] ?? '');
const out = resolve(process.argv[3] ?? 'src/assets/stickers/kenney');
const MODELS = ['building-a', 'building-c', 'building-f', 'building-h', 'building-n'];
const types = { '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.html': 'text/html' };
const html = `<!doctype html><body style="margin:0"><canvas id=c width=512 height=512></canvas>
<script type="importmap">{"imports":{"three":"/nm/three/build/three.module.js","three/addons/":"/nm/three/examples/jsm/"}}</script>
<script type="module">
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const r = new T.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true });
r.setClearColor(0, 0); r.outputColorSpace = T.SRGBColorSpace;
window.render = async (name) => {
  const gltf = await new GLTFLoader().loadAsync('/kit/' + name + '.glb');
  const s = new T.Scene(); s.add(gltf.scene);
  s.add(new T.HemisphereLight(0xffffff, 0x8c7aaa, 1.6));
  const d = new T.DirectionalLight(0xffffff, 2); d.position.set(-3, 6, 4); s.add(d);
  const box = new T.Box3().setFromObject(gltf.scene); const ctr = box.getCenter(new T.Vector3()); const sz = box.getSize(new T.Vector3());
  const m = Math.max(sz.x, sz.y * 1.1, sz.z) * 0.9;
  const cam = new T.OrthographicCamera(-m, m, m, -m, 0.1, 100);
  cam.position.copy(ctr).add(new T.Vector3(1, 0.85, 1).normalize().multiplyScalar(30)); cam.lookAt(ctr);
  r.render(s, cam); return c.toDataURL('image/png');
};
</script>`;
const server = createServer((req, res) => {
  const u = decodeURIComponent(req.url);
  try {
    if (u === '/') { res.setHeader('content-type', 'text/html'); return res.end(html); }
    const file = u.startsWith('/nm/') ? join('node_modules', u.slice(4)) : join(kit, 'Models', 'GLB format', u.slice(5));
    res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream'); res.end(readFileSync(file));
  } catch { res.statusCode = 404; res.end(); }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', (e) => console.error(e));
await page.goto(`http://localhost:${port}/`);
mkdirSync(out, { recursive: true });
for (const name of MODELS) {
  const url = await page.evaluate((n) => window.render(n), name);
  const png = Buffer.from(url.split(',')[1], 'base64');
  const webp = await sharp(png).trim().resize(256, 256, { fit: 'inside' }).webp({ quality: 85 }).toBuffer();
  writeFileSync(join(out, `${name}.webp`), webp);
  console.log(name, webp.length);
}
await browser.close(); server.close();
