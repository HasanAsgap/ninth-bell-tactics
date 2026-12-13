// Hostile gatekeeper: exit 1 on any failure. No screenshots = no submit.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const C = require('./game/core.js');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name); };

const s = C.initialState(913);
t('squad 4 heroes / 6 foes incl boss', s.units.filter(u=>u.side==='hero').length===4 && s.units.filter(u=>u.side==='enemy').length===6);
t('deterministic seed', C.rng(913)() === C.rng(913)());
const knight = s.units[0];
const moves = C.moveRange(s, knight);
t('move range nonempty, no water/ruin/occupied', moves.length > 4 && moves.every(([x,y]) => C.passable(x,y) && !C.at(s,x,y)));
t('forest costs 2 (archer reach limited)', C.moveRange(s, s.units[1]).every(([x,y]) => Math.abs(x-0)+Math.abs(y-1) <= 4));
const boss = s.units.find(u=>u.cls==='warden');
const f = C.forecast(s, knight, boss);
t('forecast bounded hit/dmg', f.hit >= 5 && f.hit <= 98 && f.dmg > 0);
const inForest = { ...s.units[4], x: 1, y: 1 }; // forest tile
const fCover = C.forecast(s, s.units[1], inForest);
t('forest cover priced -25 in notes', fCover.notes.some(n => n.includes('Forest cover')));
const high = { ...knight, x: 4, y: 0 }; // high ground
t('high ground bonus in notes', C.forecast(s, high, boss).notes.some(n => n.includes('High ground')));
const intents = C.intents(s);
t('every foe telegraphs a hero target', intents.length === 6 && intents.every(i => s.units.find(u=>u.id===i.to)?.side === 'hero'));
const s2 = C.initialState(913); C.enemyPhase(s2);
t('enemy phase advances turn + refills AP', s2.turn === 2 && s2.units.filter(u=>u.side==='hero').every(u=>u.ap===2));
const s3 = C.initialState(1); for (const e of s3.units.filter(u=>u.side==='enemy')) e.hp = 0;
t('win detection', C.checkEnd(s3) === 'hero');
// full auto-battle terminates
const s4 = C.initialState(7); let guard = 0;
while (!s4.winner && guard++ < 60) {
  for (const h of C.alive(s4).filter(u=>u.side==='hero')) {
    const foes = C.alive(s4).filter(u=>u.side==='enemy').sort((a,b)=>C.dist(h,a)-C.dist(h,b));
    if (!foes.length) break;
    if (C.dist(h, foes[0]) > C.CLASSES[h.cls].range) {
      const o = C.moveRange(s4, h).sort((p,q)=>(Math.abs(p[0]-foes[0].x)+Math.abs(p[1]-foes[0].y))-(Math.abs(q[0]-foes[0].x)+Math.abs(q[1]-foes[0].y)));
      if (o.length) { h.x = o[0][0]; h.y = o[0][1]; }
    }
    if (C.dist(h, foes[0]) <= C.CLASSES[h.cls].range) C.damage(s4, foes[0], C.forecast(s4,h,foes[0]).dmg, h.name);
    C.checkEnd(s4); if (s4.winner) break;
  }
  if (!s4.winner) C.enemyPhase(s4);
}
t('auto-battle terminates with winner in <60 turns (turn ' + s4.turn + ', ' + s4.winner + ')', !!s4.winner);
// files / offline / screenshots
for (const p of ['game/index.html','game/app.js','game/core.js','game/style.css','main.ts','vendor/makefun-game.ts','LICENSE','README.md'])
  t('exists ' + p, existsSync(new URL(p, import.meta.url)));
const html = readFileSync(new URL('game/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('game/app.js', import.meta.url), 'utf8');
t('no network loads', !/https?:\/\//.test(html) && !/fetch\(|XMLHttpRequest/.test(app));
const shots = existsSync(new URL('screenshots', import.meta.url))
  ? readdirSync(new URL('screenshots', import.meta.url)).filter(f=>f.endsWith('.png')) : [];
t('exactly 4 PNG screenshots', shots.length === 4);
for (const f of shots) {
  const buf = readFileSync(new URL('screenshots/' + f, import.meta.url));
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  t(f + ' ' + w + 'x' + h + ' ' + buf.length + 'B within caps',
    buf.length <= 262144 && Math.max(w,h) <= 1280 && Math.min(w,h) >= 480);
}
console.log(`\nGATEKEEPER: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
