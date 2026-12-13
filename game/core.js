// Ninth Bell Tactics — deterministic core rules (browser + Node tests).
(function (root) {
  'use strict';
  const W = 9, H = 7;
  // . plain  F forest(cover)  ^ high ground  ~ water  # ruin(wall)  S shrine
  const TERRAIN = [
    '....^....',
    '.FF...##.',
    '.F..S....',
    '...~~~.^.',
    '.^..~..F.',
    '..##...FF',
    '....^....',
  ];
  const key = (x, y) => x + ',' + y;
  const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const tile = (x, y) => TERRAIN[y][x];
  const passable = (x, y) => inB(x, y) && tile(x, y) !== '~' && tile(x, y) !== '#';
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // Seeded RNG (mulberry32) — same seed, same battle, every replay.
  function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  const CLASSES = {
    knight: { name: 'Knight', hp: 34, move: 3, range: 1, dmg: 11, hit: 90, color: '#e8b34b', abilities: ['Shield Wall', 'Bell Slam'] },
    archer: { name: 'Archer', hp: 22, move: 4, range: 4, dmg: 9, hit: 82, color: '#7fd08a', abilities: ['Pinning Shot', 'Rain of Arrows'] },
    mage:   { name: 'Mage',   hp: 20, move: 3, range: 3, dmg: 12, hit: 78, color: '#b48ce8', abilities: ['Ember Nova', 'Frost Bind'] },
    cleric: { name: 'Cleric', hp: 24, move: 3, range: 3, dmg: 7, hit: 85, color: '#7fc7d8', abilities: ['Mend', 'Sanctuary'] },
    husk:   { name: 'Husk',   hp: 18, move: 3, range: 1, dmg: 8, hit: 75, color: '#c65b4e', abilities: ['Rend'] },
    spitter:{ name: 'Spitter',hp: 16, move: 3, range: 3, dmg: 8, hit: 72, color: '#d88a4e', abilities: ['Acid Spit'] },
    warden: { name: 'Bell Warden', hp: 58, move: 2, range: 2, dmg: 14, hit: 80, color: '#e04e5e', abilities: ['Toll of Ruin'] },
  };
  function unit(id, cls, side, x, y, name) {
    const c = CLASSES[cls];
    return { id, cls, side, x, y, name: name || c.name, hp: c.hp, maxHp: c.hp, ap: 2, status: [], shield: 0 };
  }
  function initialState(seed) {
    return {
      seed: seed || 913, turn: 1, phase: 'player', winner: null, log: [],
      units: [
        unit('k', 'knight', 'hero', 1, 3, 'Serra · Knight'),
        unit('a', 'archer', 'hero', 0, 1, 'Ivo · Archer'),
        unit('m', 'mage', 'hero', 0, 5, 'Mira · Mage'),
        unit('c', 'cleric', 'hero', 1, 5, 'Tomas · Cleric'),
        unit('e1', 'husk', 'enemy', 7, 2), unit('e2', 'husk', 'enemy', 8, 4),
        unit('e3', 'spitter', 'enemy', 7, 5), unit('e4', 'spitter', 'enemy', 6, 0),
        unit('e5', 'husk', 'enemy', 8, 1), unit('boss', 'warden', 'enemy', 8, 3),
      ],
    };
  }
  const alive = (s) => s.units.filter((u) => u.hp > 0);
  const at = (s, x, y) => alive(s).find((u) => u.x === x && u.y === y);
  // BFS move range; forest costs 2, occupied/water/ruin blocked.
  function moveRange(s, u) {
    const budget = CLASSES[u.cls].move, seen = new Map([[key(u.x, u.y), 0]]), q = [[u.x, u.y, 0]];
    while (q.length) {
      const [x, y, c] = q.shift();
      for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nx = x + dx, ny = y + dy;
        if (!passable(nx, ny) || at(s, nx, ny)) continue;
        const nc = c + (tile(nx, ny) === 'F' ? 2 : 1);
        if (nc <= budget && (seen.get(key(nx, ny)) === undefined || nc < seen.get(key(nx, ny)))) {
          seen.set(key(nx, ny), nc); q.push([nx, ny, nc]);
        }
      }
    }
    seen.delete(key(u.x, u.y));
    return [...seen.keys()].map((k) => k.split(',').map(Number));
  }
  // Forecast: cover, elevation and range all priced in before you commit.
  function forecast(s, atk, def) {
    const c = CLASSES[atk.cls], d = dist(atk, def);
    let hit = c.hit, notes = [];
    if (tile(def.x, def.y) === 'F') { hit -= 25; notes.push('Forest cover −25%'); }
    if (tile(atk.x, atk.y) === '^') { hit += 15; notes.push('High ground +15%'); }
    if (tile(def.x, def.y) === '^') { hit -= 10; notes.push('Target elevated −10%'); }
    if (d > 2) { hit -= (d - 2) * 4; notes.push('Long range −' + (d - 2) * 4 + '%'); }
    if (def.shield > 0) notes.push('Shield absorbs ' + def.shield);
    hit = Math.max(5, Math.min(98, hit));
    const dmg = Math.max(1, c.dmg - (def.shield || 0));
    return { hit, dmg, crit: 12, kill: dmg >= def.hp, notes, inRange: d <= c.range && d >= 1 };
  }
  function damage(s, target, amount, source) {
    const absorbed = Math.min(target.shield || 0, amount);
    target.shield -= absorbed;
    const dealt = amount - absorbed;
    target.hp = Math.max(0, target.hp - dealt);
    s.log.push(source + ' → ' + target.name + ' −' + dealt + (absorbed ? ' (' + absorbed + ' shielded)' : '') + (target.hp === 0 ? ' · DOWN' : ''));
    return dealt;
  }
  function checkEnd(s) {
    const heroes = alive(s).filter((u) => u.side === 'hero'), foes = alive(s).filter((u) => u.side === 'enemy');
    if (!foes.length) s.winner = 'hero';
    else if (!heroes.length) s.winner = 'enemy';
    return s.winner;
  }
  // Enemy intent: telegraphed, deterministic — who each foe will strike.
  function intents(s) {
    return alive(s).filter((u) => u.side === 'enemy').map((e) => {
      const heroes = alive(s).filter((u) => u.side === 'hero')
        .sort((a, b) => dist(e, a) - dist(e, b) || a.hp - b.hp);
      const t = heroes[0];
      return { from: e.id, to: t ? t.id : null, dmg: CLASSES[e.cls].dmg, label: CLASSES[e.cls].abilities[0] };
    });
  }
  // Enemy phase: advance toward nearest hero, strike if in range. Seeded.
  function enemyPhase(s) {
    const rand = rng(s.seed * 1000 + s.turn);
    for (const e of alive(s).filter((u) => u.side === 'enemy')) {
      if (s.winner) break;
      let heroes = alive(s).filter((u) => u.side === 'hero').sort((a, b) => dist(e, a) - dist(e, b));
      if (!heroes.length) break;
      if (dist(e, heroes[0]) > CLASSES[e.cls].range) {
        const opts = moveRange(s, e).sort((p, q) =>
          (Math.abs(p[0]-heroes[0].x)+Math.abs(p[1]-heroes[0].y)) -
          (Math.abs(q[0]-heroes[0].x)+Math.abs(q[1]-heroes[0].y)));
        if (opts.length) { e.x = opts[0][0]; e.y = opts[0][1]; }
        heroes = alive(s).filter((u) => u.side === 'hero').sort((a, b) => dist(e, a) - dist(e, b));
      }
      const t = heroes[0];
      if (t && dist(e, t) <= CLASSES[e.cls].range) {
        const f = forecast(s, e, t);
        if (rand() * 100 < f.hit) damage(s, t, f.dmg, e.name);
        else s.log.push(e.name + ' → ' + t.name + ' · MISS (' + f.hit + '%)');
      }
      checkEnd(s);
    }
    s.turn += 1;
    for (const u of alive(s)) if (u.side === 'hero') u.ap = 2;
    s.phase = 'player';
    return s;
  }
  const api = { W, H, TERRAIN, CLASSES, tile, passable, dist, rng, initialState, alive, at, moveRange, forecast, damage, checkEnd, intents, enemyPhase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.TacticsCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
