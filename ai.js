// The computer player. Runs as a worker so the 3D scene keeps moving while it thinks.
import { VAL, isW, side, inCheck, moves, apply, key } from './rules.js?v=29a27335';

// how good a position is for the side to move
function score(s) {
  let v = 0, heavy = 0; for (const p of s.b) if (p && 'qrQR'.includes(p)) heavy++;
  s.b.forEach((p, i) => {
    if (!p) return; const l = p.toLowerCase(), w = isW(p), x = i % 8, y = i >> 3, c = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)), up = w ? 7 - y : y;
    let n = VAL[l];
    if (l === 'p') n += c * 7 + (up - 1) * (heavy < 3 ? 16 : 6); else if (l === 'k') n += heavy < 3 ? c * 10 : -c * 14 + (up === 0 && (x > 5 || x < 3) ? 22 : 0);
    else if (l === 'q') n += c * 2; else if (l === 'r') n += up === 6 ? 18 : 0; else n += c * 9 - (up === 0 ? 14 : 0);
    v += w ? n : -n;
  });
  return s.t === 'w' ? v : -v;
}
const gain = (s, m) => (s.b[m.to] ? 10 * VAL[s.b[m.to].toLowerCase()] - VAL[s.b[m.f].toLowerCase()] + 1e4 : 0) + (m.pr === 'q' ? 9e3 : 0);
const order = (s, ms) => ms.map(m => [gain(s, m), m]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
let stop = 0;
// keep looking while pieces are being captured, so it doesn't stop in the middle of a trade
function quiet(s, a, z, d) {
  const v = score(s); if (v >= z || !d) return v; if (v > a) a = v;
  for (const m of order(s, moves(s).filter(m => s.b[m.to] || m.pr === 'q'))) { const v = -quiet(apply(s, m), -z, -a, d - 1); if (v >= z) return v; if (v > a) a = v }
  return a;
}
function search(s, d, a, z, ply) {
  if (Date.now() > stop) throw 0;
  const ms = moves(s); if (!ms.length) return inCheck(s) ? -1e6 + ply : 0; if (s.h >= 100) return 0; if (d <= 0) return quiet(s, a, z, 4);
  for (const m of order(s, ms)) { const v = -search(apply(s, m), d - 1, -z, -a, ply + 1); if (v >= z) return v; if (v > a) a = v }
  return a;
}
// level 0 easy, 1 medium, 2 hard. seen counts earlier positions, so it can avoid or accept a repeat
export function think(s, level, seen = {}, ms = 1500) {
  let list = order(s, moves(s)); if (list.length < 2) return list[0];
  if (level < 2) list = list.filter(m => !m.pr || m.pr === 'q');
  if (level === 0 && Math.random() < .3) return list[Math.random() * list.length | 0];
  const noise = [70, 14, 3][level], deep = [0, 1, 6][level]; let top = list[0]; stop = Date.now() + ms;
  try {
    for (let d = 0; d <= deep; d++) {
      const got = []; let a = -1e9;
      for (const m of list) { const n = apply(s, m), v = (seen[key(n)] || 0) >= 2 ? 0 : -search(n, d, -1e9, -a + noise * 2, 1); got.push([v + Math.random() * noise, m]); if (v > a) a = v }
      got.sort((x, y) => y[0] - x[0]); top = got[0][1]; list = got.map(x => x[1]); if (got[0][0] > 9e5) break;
    }
  } catch (e) { if (e !== 0) throw e }
  return top;
}
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => postMessage({ id: e.data.id, m: think(e.data.s, e.data.level, e.data.seen) });
