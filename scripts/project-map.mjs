#!/usr/bin/env node
/**
 * scripts/project-map.mjs
 * -------------------------------------------------------------------------
 * "Endpoint map để quản lý" — phiên bản executable. Chạy bất kỳ lúc nào, script
 * sẽ quét codebase TƯƠNG TỰ thực tế để ra map luôn cập nhật ( không cần sửa
 * tay như file .md static ).
 *
 * Usage:
 *   node scripts/project-map.mjs                 # in ra toàn bộ map
 *   node scripts/project-map.mjs --search auth   # lọc route/endpoint/file chứa từ khóa
 *   node scripts/project-map.mjs --out out.md    # ghi luôn map ra file (tuỳ chọn)
 *   node scripts/project-map.mjs --json          # xuất JSON ( để pipe / automation )
 *
 * Zero dependencies — chỉ dùng Node built-ins (fs, path, url).
 * -------------------------------------------------------------------------
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT =
  process.env.PM_ROOT || join(dirname(fileURLToPath(import.meta.url)), '..');

const APP_FE = join(ROOT, 'apps/frontend/src/app');
const APP_API = join(ROOT, 'apps/api/src/app');
const BE_MOD = join(ROOT, 'apps/backend/src/modules');
const AI_MAIN = join(ROOT, 'apps/ai-service/main.py');
const FE_COMP = join(ROOT, 'apps/frontend/src/components');

const argv = process.argv.slice(2);
const search = argv.includes('--search')
  ? argv[argv.indexOf('--search') + 1] || ''
  : '';
const asJson = argv.includes('--json');
const outFile = argv.includes('--out')
  ? argv[argv.indexOf('--out') + 1]
  : null;

// ---- helpers ----------------------------------------------------------------
const exists = (p) => {
  try { statSync(p); return true; } catch { return false; }
};
const walk = (dir, exts, acc = []) => {
  if (!exists(dir)) return acc;
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return acc; }
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, exts, acc);
    else if (exts.some((x) => e.name.endsWith(x))) acc.push(full);
  }
  return acc;
};
const rel = (p) => relative(ROOT, p).replace(/\\/g, '/');
const feRoute = (fileRel) => {
  let r = fileRel.replace(/\\/g, '/');
  if (r.endsWith('/page.tsx')) r = r.slice(0, -'/page.tsx'.length);
  else if (r.endsWith('/route.ts')) r = r.slice(0, -'/route.ts'.length);
  if (r === '' ) return '/';
  // /[id] -> /:id ; /[...slug] -> /*slug
  r = r.replace(/\[\.{3}(\w+)\]/g, '*:$1').replace(/\[(\w+)\]/g, ':$1');
  return '/' + r;
};
const methodColor = { GET: 'GET ', POST: 'POST', PUT: 'PUT ', PATCH: 'PATCH', DELETE: 'DELETE' };

// ---- BE NestJS controllers ---------------------------------------------------
const beRoutes = [];
for (const f of walk(BE_MOD, ['.controller.ts'])) {
  const src = readFileSync(f, 'utf8');
  const baseMatch = src.match(/@Controller\(\s*['"`]([^'"`]+)['"`](?:\s*,[^)]*)?\)/);
  const base = baseMatch ? baseMatch[1] : '';
  for (const line of src.split('\n')) {
    const m = line.match(/@(Get|Post|Put|Patch|Delete)\s*(?:\([\s]*)?['"`]?([^'")`]* )?['"`]?([^'"`\n]*)/);
    // robust parse: find decorator + arg
    const d = line.match(/@(Get|Post|Put|Patch|Delete)\(([^)]*)\)/);
    if (!d) continue;
    let p = d[2].trim().replace(/['"`]/g, '');
    if (p === '') p = '/';
    beRoutes.push({ module: relative(BE_MOD, f).replace(/\.controller\.ts$/, ''), base, method: d[1].toUpperCase(), path: p, file: rel(f) });
  }
}
// clean: merge base+path
beRoutes.forEach((r) => {
  r.full = (r.base ? '/' + r.base : '') + (r.path === '/' ? '' : r.path);
});

// ---- BFF (apps/api) routes ---------------------------------------------------
const bffRoutes = [];
for (const f of walk(APP_API, ['.route.ts', '.route.js'])) {
  const src = readFileSync(f, 'utf8');
  let base = feRoute(rel(f).replace(/^apps\/api\/src\/app/, 'app'));
  for (const line of src.split('\n')) {
    const m = line.match(/export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\b/);
    if (m) bffRoutes.push({ method: m[1], route: base, file: rel(f) });
  }
}

// ---- FE (Next App Router) pages ---------------------------------------------
const fePages = [];
for (const f of walk(APP_FE, ['.tsx', '.ts'])) {
  const r = rel(f).replace(/^apps\/frontend\/src\/app\//, '');
  if (r === 'layout.tsx' || r === 'loading.tsx' || r === 'error.tsx' || r === 'template.tsx') continue;
  if (r.endsWith('/page.tsx') || r === 'page.tsx' || r.endsWith('/route.ts')) {
    fePages.push({ route: feRoute(r.replace(/^apps\/frontend\/src\/app\//, 'app')), file: rel(f) });
  }
}
// de-dup by route
const feRoutes = Array.from(new Map(fePages.map((p) => [p.route, p])).values()).sort((a, b) => a.route.localeCompare(b.route));

// ---- AI service (FastAPI) ---------------------------------------------------
const aiRoutes = [];
if (exists(AI_MAIN)) {
  for (const line of readFileSync(AI_MAIN, 'utf8').split('\n')) {
    const m = line.match(/@app\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/);
    if (m) aiRoutes.push({ method: m[1].toUpperCase(), path: m[2], file: rel(AI_MAIN) });
  }
}

// ---- FE component tree -------------------------------------------------------
const compTree = {};
const scanComp = (dir, into) => {
  if (!exists(dir)) return;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) { into[e.name] = {}; scanComp(full, into[e.name]); }
    else into[e.name] = null;
  }
};
scanComp(FE_COMP, compTree);
const compFiles = walk(FE_COMP, ['.tsx', '.ts']);

// ---- filters ----------------------------------------------------------------
const kw = search.toLowerCase();
const matchKw = (s) => !kw || s.toLowerCase().includes(kw);
const filteredBe = beRoutes.filter((r) => matchKw(r.full + r.file + r.module));
const filteredBff = bffRoutes.filter((r) => matchKw(r.route + r.file));
const filteredFe = feRoutes.filter((r) => matchKw(r.route + r.file));
const filteredAi = aiRoutes.filter((r) => matchKw(r.path + r.file));
const filteredComp = compFiles.filter((f) => matchKw(rel(f)));

// ---- output -----------------------------------------------------------------
const lines = [];
const out = (s = '') => lines.push(s);

out('================================================================');
out('  PROJECT MAP  ·  QL_NhanVien_Hackathon (ATS)');
out('  (quét tự động từ codebase — luôn đồng bộ, không cần sửa tay)');
out('  Cú pháp:  node scripts/project-map.mjs [--search <kw>] [--out f.md] [--json]');
out('================================================================\n');

out('# 1. SERVICE MAP (docker-compose)');
out('  - frontend :3000   (apps/frontend/Dockerfile.dev)   npx next dev');
out('  - api(BFF) :3001   (apps/api/Dockerfile.dev)        BFF proxy → backend');
out('  - backend  :7860   (apps/backend/Dockerfile.dev)    NestJS + Prisma');
out('  - ai-svc   :5000   (apps/ai-service/Dockerfile)     Python/FastAPI');
out('  - postgres :5432   redis :6379\n');

out('# 2. FLOW: Google OAuth → JWT → BFF → Backend → DB/AI');
out('  User → FE:3000 → /auth/google(callback Google) → Backend /auth/google/callback');
out('  → JWT httpOnly cookie → redirect FE:/auth/callback?token= → ');
out('  FE gọi BFF http://localhost:3001/api/* → BFF catch-all proxy → Backend:7860');
out('  → Prisma/Postgres ; Backend gọi AI http://ai-service:5000 khi cần\n');

out('# 3. BACKEND NestJS ENDPOINTS (base: http://backend:7860)');
if (filteredBe.length) {
  out('  ' + 'METHOD'.padEnd(7) + 'PATH'.padEnd(42) + 'module | file');
  out('  ' + '------'.padEnd(7) + '---'.padEnd(42) + '------');
  for (const r of filteredBe) {
    out('  ' + (methodColor[r.method] || r.method).padEnd(7) + r.full.padEnd(42) + r.module.padEnd(10) + ' ' + r.file);
  }
} else out('  (không tìm thấy controller nào)');
out('');

out('# 4. BFF ROUTES (apps/api) — proxy /api/* → Backend');
if (filteredBff.length) {
  for (const r of filteredBff) out('  ' + (methodColor[r.method] || r.method).padEnd(7) + r.route.padEnd(28) + ' ' + r.file);
} else out('  (không tìm thấy route nào)');
out('');

out('# 5. AI SERVICE ENDPOINTS (http://ai-service:5000)');
if (filteredAi.length) {
  for (const r of filteredAi) out('  ' + (methodColor[r.method] || r.method).padEnd(7) + r.path.padEnd(28) + ' ' + r.file);
} else out('  (không tìm thấy route nào)');
out('');

out('# 6. FRONTEND ROUTES (Next App Router) — route → page.tsx');
if (filteredFe.length) {
  out('  ' + 'ROUTE'.padEnd(40) + 'file');
  out('  ' + '-----'.padEnd(40));
  for (const r of filteredFe) out('  ' + r.route.padEnd(40) + ' ' + r.file);
} else out('  (không tìm thấy page nào)');
out('');

out('# 7. COMPONENT TREE (apps/frontend/src/components)');
const renderTree = (node, prefix, isLast) => {
  const keys = Object.keys(node).filter((k) => !k.endsWith('.tsx') && !k.endsWith('.ts'));
  const files = Object.keys(node).filter((k) => k.endsWith('.tsx') || k.endsWith('.ts')).sort();
  for (const k of keys) {
    const last = isLast && keys.indexOf(k) === keys.length - 1 && files.length === 0;
    out('  ' + prefix + (last ? '└─ ' : '├─ ') + k + '/');
    renderTree(node[k], prefix + (last ? '   ' : '│  '), isLast);
  }
  for (let i = 0; i < files.length; i++) {
    const k = files[i];
    const last = isLast && i === files.length - 1;
    out('  ' + prefix + (last ? '└─ ' : '├─ ') + k);
  }
};
renderTree(compTree, '', true);
out('');

out('# 8. QUICK EDIT (đi tới file cần sửa)');
if (kw) out('  (đang lọc từ khóa: "' + kw + '")');
if (filteredComp.length) {
  for (const f of filteredComp) out('  $ code ' + rel(f));
} else if (kw) {
  out('  (không file component nào khớp từ khóa)');
} else {
  out('  Dùng:  node scripts/project-map.mjs --search <từ-khoá>');
  out('  ví dụ: node scripts/project-map.mjs --search auth');
}
out('');
out('================================================================');

const text = lines.join('\n') + '\n';
if (asJson) {
  const json = JSON.stringify({ serviceMap: true, be: filteredBe, bff: filteredBff, ai: filteredAi, fe: filteredFe, components: filteredComp.map(rel) }, null, 2);
  writeFileSync(outFile || '/dev/stdout', json);
} else {
  writeFileSync(outFile || '/dev/stdout', text);
}
if (outFile) console.error('✓ written to ' + outFile);
