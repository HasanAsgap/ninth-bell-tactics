// Ninth Bell Tactics — isometric renderer + interaction.
'use strict';
const C = window.TacticsCore;
const cv = document.getElementById('board'), ctx = cv.getContext('2d');
const TW = 92, TH = 46, OX = 460, OY = 66;
let S = C.initialState(913);
let sel = 'k', mode = 'move', hover = null, undoSnap = null, aoeCenter = null;
const byId = (id) => S.units.find((u) => u.id === id);
const iso = (x, y) => [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2];
function poly(pts, fill, stroke, lw) {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
  ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
}
const TILE_FILL = { '.': '#4a7268', F: '#35634c', '^': '#9a7f4a', '~': '#2b7fa3', '#': '#6a6a76', S: '#a8893a' };
function drawTile(x, y) {
  const [cx, cy] = iso(x, y), t = C.tile(x, y);
  const lift = t === '^' ? 12 : t === '#' ? 20 : 0;
  const top = [[cx, cy - TH/2 - lift], [cx + TW/2, cy - lift], [cx, cy + TH/2 - lift], [cx - TW/2, cy - lift]];
  if (lift) { // cliff faces
    poly([top[3], top[2], [cx, cy + TH/2], [cx - TW/2, cy]], '#00000055');
    poly([top[2], top[1], [cx + TW/2, cy], [cx, cy + TH/2]], '#00000088');
  }
  const shade = (x + y) % 2 ? '#ffffff10' : '#00000014';
  poly(top, TILE_FILL[t], '#0d151766', 1); poly(top, shade);
  ctx.save(); ctx.translate(cx, cy - lift);
  if (t === 'F') for (const [dx, dy, s] of [[-18, 2, 1], [10, -4, 1.25], [22, 6, .8]]) {
    ctx.fillStyle = '#173d2a'; ctx.beginPath();
    ctx.moveTo(dx, dy - 30*s); ctx.lineTo(dx - 11*s, dy + 4); ctx.lineTo(dx + 11*s, dy + 4); ctx.fill();
    ctx.fillStyle = '#2e7d4f'; ctx.beginPath();
    ctx.moveTo(dx, dy - 34*s); ctx.lineTo(dx - 8*s, dy - 6); ctx.lineTo(dx + 8*s, dy - 6); ctx.fill();
  }
  if (t === '~') { ctx.strokeStyle = '#9fd4e8aa'; ctx.lineWidth = 2;
    for (const dy of [-6, 4]) { ctx.beginPath(); ctx.arc(-10, dy, 9, .2, 2.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, dy + 2, 9, .2, 2.6); ctx.stroke(); } }
  if (t === '#') { ctx.fillStyle = '#6a6a74'; ctx.fillRect(-16, -34, 12, 22); ctx.fillRect(2, -26, 14, 14);
    ctx.fillStyle = '#83838e'; ctx.fillRect(-16, -34, 12, 5); }
  if (t === '^') { ctx.fillStyle = '#c9a95e'; ctx.beginPath();
    ctx.moveTo(0, -20); ctx.lineTo(-13, 2); ctx.lineTo(13, 2); ctx.fill(); }
  if (t === 'S') { ctx.fillStyle = '#f3d98b'; ctx.font = '26px Georgia'; ctx.textAlign = 'center';
    ctx.shadowColor = '#e8b34b'; ctx.shadowBlur = 16; ctx.fillText('◉', 0, -8); ctx.shadowBlur = 0;
    ctx.strokeStyle = '#e8b34b'; ctx.beginPath(); ctx.ellipse(0, 4, 26, 12, 0, 0, 7); ctx.stroke(); }
  ctx.restore();
  return top;
}
function drawUnit(u) {
  const [cx, cy0] = iso(u.x, u.y), lift = C.tile(u.x, u.y) === '^' ? 12 : 0, cy = cy0 - lift;
  const c = C.CLASSES[u.cls], hero = u.side === 'hero', big = u.cls === 'warden' ? 1.35 : 1;
  ctx.fillStyle = '#00000066'; ctx.beginPath(); ctx.ellipse(cx, cy + 8, 20*big, 8*big, 0, 0, 7); ctx.fill();
  if (u.id === sel) { ctx.strokeStyle = '#f3d98b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 8, 30, 14, 0, 0, 7); ctx.stroke(); }
  // cloak body
  ctx.fillStyle = c.color; ctx.beginPath();
  ctx.moveTo(cx, cy - 46*big); ctx.quadraticCurveTo(cx + 17*big, cy - 26*big, cx + 14*big, cy + 6);
  ctx.lineTo(cx - 14*big, cy + 6); ctx.quadraticCurveTo(cx - 17*big, cy - 26*big, cx, cy - 46*big); ctx.fill();
  ctx.fillStyle = '#00000033'; ctx.beginPath();
  ctx.moveTo(cx, cy - 46*big); ctx.quadraticCurveTo(cx + 17*big, cy - 26*big, cx + 14*big, cy + 6);
  ctx.lineTo(cx, cy + 6); ctx.fill();
  // head + helm/hood
  ctx.fillStyle = '#e8c39a'; ctx.beginPath(); ctx.arc(cx, cy - 50*big, 9*big, 0, 7); ctx.fill();
  ctx.fillStyle = hero ? '#2b3a3d' : '#3d1f24'; ctx.beginPath();
  ctx.arc(cx, cy - 54*big, 10*big, Math.PI, 0); ctx.fill();
  if (u.cls === 'warden') { ctx.strokeStyle = '#f3d98b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy - 66*big, 12, 0, 7); ctx.stroke(); }
  // weapon by class
  ctx.strokeStyle = '#e9e2d0'; ctx.lineWidth = 3; ctx.beginPath();
  if (u.cls === 'knight') { ctx.moveTo(cx + 14, cy - 34); ctx.lineTo(cx + 26, cy - 58); }
  else if (u.cls === 'archer') { ctx.arc(cx + 16, cy - 34, 16, -1.2, 1.2); }
  else if (u.cls === 'mage' || u.cls === 'cleric') { ctx.moveTo(cx + 14, cy - 6); ctx.lineTo(cx + 20, cy - 62); }
  else { ctx.moveTo(cx - 14, cy - 30); ctx.lineTo(cx - 26, cy - 48); ctx.moveTo(cx + 14, cy - 30); ctx.lineTo(cx + 26, cy - 48); }
  ctx.stroke();
  if (u.cls === 'mage' || u.cls === 'cleric') { ctx.fillStyle = c.color;
    ctx.shadowColor = c.color; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(cx + 20, cy - 64, 6, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
  if (u.shield > 0) { ctx.strokeStyle = '#9fd4e8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy - 28*big, 24*big, 0, 7); ctx.stroke(); }
  // HP bar + name
  const w = 46*big; ctx.fillStyle = '#0a1011'; ctx.fillRect(cx - w/2, cy - 76*big, w, 7);
  ctx.fillStyle = hero ? '#7fd08a' : '#e04e5e';
  ctx.fillRect(cx - w/2 + 1, cy - 76*big + 1, (w - 2) * u.hp / u.maxHp, 5);
  ctx.fillStyle = '#fff'; ctx.font = '700 11px Georgia'; ctx.textAlign = 'center';
  ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
  ctx.fillText(u.name.split(' · ')[0] + ' ' + u.hp, cx, cy - 82*big); ctx.shadowBlur = 0;
  if (!hero) { ctx.fillStyle = '#ff7a6b'; ctx.font = '15px Georgia';
    ctx.fillText('▼ ' + C.CLASSES[u.cls].dmg, cx + 30*big, cy - 62*big); }
}
function highlights() {
  const u = byId(sel); if (!u || u.side !== 'hero' || u.ap <= 0) return;
  if (mode === 'move') for (const [x, y] of C.moveRange(S, u)) {
    const [cx, cy] = iso(x, y), lift = C.tile(x, y) === '^' ? 12 : 0;
    poly([[cx, cy - TH/2 - lift], [cx + TW/2, cy - lift], [cx, cy + TH/2 - lift], [cx - TW/2, cy - lift]],
      '#4db8e855', '#9fd4e8', 1.5);
  }
  if (mode === 'attack' || mode === 'ability')
    for (const e of C.alive(S).filter((v) => v.side === 'enemy')) {
      const [cx, cy] = iso(e.x, e.y);
      ctx.strokeStyle = C.dist(u, e) <= C.CLASSES[u.cls].range + (mode === 'ability' ? 1 : 0) ? '#ff7a6b' : '#ff7a6b44';
      ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy + 8, 30, 14, 0, 0, 7); ctx.stroke();
    }
  if (aoeCenter) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    const x = aoeCenter[0] + dx, y = aoeCenter[1] + dy;
    if (x < 0 || y < 0 || x >= C.W || y >= C.H) continue;
    const [cx, cy] = iso(x, y);
    poly([[cx, cy - TH/2], [cx + TW/2, cy], [cx, cy + TH/2], [cx - TW/2, cy]], '#e86a2a66', '#ffb36b', 2);
  }
}
function intentLines() {
  ctx.save(); ctx.setLineDash([6, 6]);
  for (const it of C.intents(S)) {
    const a = byId(it.from), b = byId(it.to); if (!a || !b) continue;
    const [x1, y1] = iso(a.x, a.y), [x2, y2] = iso(b.x, b.y);
    ctx.strokeStyle = '#ff7a6b88'; ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x1, y1 - 40); ctx.quadraticCurveTo((x1+x2)/2, Math.min(y1, y2) - 90, x2, y2 - 40); ctx.stroke();
  }
  ctx.restore();
}
function render() {
  const g = ctx.createLinearGradient(0, 0, 0, 540);
  g.addColorStop(0, '#17323a'); g.addColorStop(.6, '#10252a'); g.addColorStop(1, '#0a181c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 920, 540);
  ctx.fillStyle = '#f3d98b22'; for (let i = 0; i < 40; i++)
    ctx.fillRect((i * 173) % 920, (i * 97) % 200, 2, 2); // stars / embers
  ctx.fillStyle = '#e8b34b'; ctx.font = 'italic 15px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('— the shrine field, ninth bell tolling —', 22, 30);
  for (let s = 0; s <= C.W + C.H - 2; s++)
    for (let x = 0; x < C.W; x++) { const y = s - x; if (y >= 0 && y < C.H) drawTile(x, y); }
  highlights(); intentLines();
  const units = C.alive(S).sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const u of units) drawUnit(u);
  renderPanels();
}
function forecastTarget() {
  const u = byId(sel);
  const foes = C.alive(S).filter((v) => v.side === 'enemy')
    .sort((a, b) => C.dist(u, a) - C.dist(u, b));
  return hover && hover.side === 'enemy' ? hover : foes[0];
}
function renderPanels() {
  document.getElementById('turn').textContent = 'TURN ' + S.turn;
  const cards = document.getElementById('cards'); cards.innerHTML = '';
  for (const u of S.units.filter((v) => v.side === 'hero')) {
    const c = C.CLASSES[u.cls], d = document.createElement('div');
    d.className = 'card' + (u.id === sel ? ' sel' : '') + (u.ap <= 0 || u.hp <= 0 ? ' done' : '');
    d.style.borderLeftColor = c.color;
    d.innerHTML = '<b>' + u.name + '</b><span class="ap">' + '◆'.repeat(Math.max(0, u.ap)) + '◇'.repeat(2 - Math.max(0, u.ap)) + '</span>' +
      '<div class="bar"><i style="width:' + (u.hp / u.maxHp * 100) + '%"></i></div>' +
      '<small>HP ' + u.hp + '/' + u.maxHp + ' · move ' + c.move + ' · range ' + c.range + ' · dmg ' + c.dmg +
      (u.shield ? ' · shield ' + u.shield : '') + '<br>' + c.abilities.join(' · ') + '</small>';
    d.onclick = () => { if (u.hp > 0) { sel = u.id; mode = 'move'; aoeCenter = null; render(); } };
    cards.appendChild(d);
  }
  const u = byId(sel), t = forecastTarget(), fc = document.getElementById('fc-body');
  if (u && t) {
    const f = C.forecast(S, u, t);
    fc.innerHTML = '<b>' + u.name + '</b> → <b>' + t.name + '</b> (HP ' + t.hp + ')<br>' +
      '<span class="big">' + f.hit + '%</span> hit · <span class="big">' + f.dmg + '</span> dmg · ' + f.crit + '% crit' +
      (f.kill ? '<br><span class="kill">⚔ LETHAL — this kill is guaranteed on hit</span>' : '') +
      (f.inRange ? '' : '<br><span class="kill">Out of range — move closer first</span>') +
      f.notes.map((n) => '<br><span class="note">· ' + n + '</span>').join('');
  }
  document.getElementById('intents').innerHTML = C.intents(S).map((it) => {
    const a = byId(it.from), b = byId(it.to);
    return '<div class="intent"><b>' + a.name + '</b><span>' + it.label + ' → ' + (b ? b.name.split(' · ')[0] : '—') + ' · ' + it.dmg + '</span></div>';
  }).join('') || '<div class="intent"><span>No foes remain.</span></div>';
  document.getElementById('log').innerHTML =
    S.log.slice(-9).map((l) => '· ' + l).join('<br>') || '· The bell tolls. Position before you strike.';
  const tb = document.getElementById('toolbar'); tb.innerHTML = '';
  const c = C.CLASSES[u.cls];
  for (const [m, label] of [['move', '➤ Move'], ['attack', '⚔ Attack · ' + c.dmg], ['ability', '✦ ' + c.abilities[0]], ['ability2', '✦ ' + c.abilities[1]]]) {
    const b = document.createElement('button'); b.textContent = label;
    if (mode === m) b.className = 'on';
    b.onclick = () => useMode(m); tb.appendChild(b);
  }
  if (S.winner) showBanner();
}
function showBanner() {
  const b = document.getElementById('banner'); b.hidden = false;
  const heroes = C.alive(S).filter((u) => u.side === 'hero').length;
  b.innerHTML = '<div><h2>' + (S.winner === 'hero' ? '🔔 THE NINTH BELL FALLS SILENT' : 'THE BELL TOLLS FOR YOU') + '</h2>' +
    '<p>Turn ' + S.turn + ' · ' + heroes + '/4 heroes standing · seed #913 — replay the same battle, beat your line.</p>' +
    '<button onclick="location.reload()">↻ PLAY AGAIN</button></div>';
}
function useMode(m) {
  const u = byId(sel); if (!u || u.ap <= 0) return;
  if (m === 'ability2') { // signature: shield / rain / nova / sanctuary
    u.ap -= 1;
    if (u.cls === 'knight') { u.shield += 10; S.log.push(u.name + ' raises Shield Wall (+10 shield)'); }
    else if (u.cls === 'cleric') { for (const h of C.alive(S).filter((v) => v.side === 'hero')) h.shield += 6;
      S.log.push(u.name + ' casts Sanctuary — whole squad +6 shield'); }
    else { mode = 'ability'; aoeCenter = [6, 3]; S.log.push(u.name + ' aims ' + C.CLASSES[u.cls].abilities[1] + ' — click a tile'); render(); return; }
    render(); return;
  }
  mode = m; if (m !== 'ability') aoeCenter = null; render();
}
function pick(mx, my) {
  let best = null, bd = 1e9;
  for (let x = 0; x < C.W; x++) for (let y = 0; y < C.H; y++) {
    const [cx, cy] = iso(x, y), d = Math.abs(mx - cx) / (TW/2) + Math.abs(my - cy) / (TH/2);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  return bd < 1.15 ? best : null;
}
cv.addEventListener('click', (ev) => {
  const r = cv.getBoundingClientRect();
  const mx = (ev.clientX - r.left) * 920 / r.width, my = (ev.clientY - r.top) * 540 / r.height;
  const cell = pick(mx, my); if (!cell) return;
  const [x, y] = cell, u = byId(sel), occ = C.at(S, x, y);
  if (occ && occ.side === 'hero') { sel = occ.id; mode = 'move'; render(); return; }
  if (!u || u.ap <= 0 || S.winner) return;
  if (mode === 'move' && !occ && C.moveRange(S, u).some(([a, b]) => a === x && b === y)) {
    undoSnap = JSON.stringify(S); u.x = x; u.y = y; u.ap -= 1;
    S.log.push(u.name + ' moves to ' + 'ABCDEFGHI'[x] + (y + 1) +
      (C.tile(x, y) === 'S' ? ' — holds the shrine' : C.tile(x, y) === '^' ? ' — high ground' : ''));
  } else if (occ && occ.side === 'enemy' && (mode === 'attack' || mode === 'ability')) {
    const f = C.forecast(S, u, occ);
    if (!f.inRange && mode === 'attack') { S.log.push('Out of range — forecast says move first.'); render(); return; }
    u.ap -= 1;
    const rand = C.rng(S.seed + S.turn * 77 + u.x * 13 + occ.hp);
    if (mode === 'ability' && u.cls === 'mage') { aoeCenter = [x, y];
      for (const e of C.alive(S).filter((v) => v.side === 'enemy' && Math.abs(v.x-x) <= 1 && Math.abs(v.y-y) <= 1))
        C.damage(S, e, 9, 'Ember Nova');
    } else if (mode === 'ability' && u.cls === 'archer') { C.damage(S, occ, 5, 'Pinning Shot');
      occ.status.push('pinned'); S.log.push(occ.name + ' is PINNED — cannot move next phase'); }
    else if (rand() * 100 < f.hit) C.damage(S, occ, f.dmg + (rand() * 100 < f.crit ? 5 : 0), u.name);
    else S.log.push(u.name + ' → ' + occ.name + ' · MISS (' + f.hit + '%)');
    C.checkEnd(S);
  } else if (mode === 'ability' && (u.cls === 'mage' || u.cls === 'archer')) {
    aoeCenter = [x, y]; u.ap -= 1;
    for (const e of C.alive(S).filter((v) => v.side === 'enemy' && Math.abs(v.x-x) <= 1 && Math.abs(v.y-y) <= 1))
      C.damage(S, e, u.cls === 'mage' ? 9 : 7, C.CLASSES[u.cls].abilities[1]);
    C.checkEnd(S);
  }
  render();
});
document.getElementById('endturn').onclick = endTurn;
function endTurn() {
  if (S.winner) return;
  for (const h of C.alive(S).filter((u) => u.side === 'hero' && C.tile(u.x, u.y) === 'S')) {
    h.hp = Math.min(h.maxHp, h.hp + 4); S.log.push(h.name + ' holds the shrine (+4 HP)'); }
  S.log.push('— enemy phase, intents resolve as telegraphed —');
  C.enemyPhase(S); mode = 'move'; aoeCenter = null; render();
}
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); endTurn(); }
  if (e.key === 'u' && undoSnap) { S = JSON.parse(undoSnap); undoSnap = null; render(); }
});
// Screenshot scenes (?scene=2..4): real states of the same battle, later turns.
const scene = new URLSearchParams(location.search).get('scene');
if (scene === '2') { // archer forecast vs forest cover
  sel = 'a'; mode = 'attack'; byId('a').x = 4; byId('a').y = 2; byId('e1').x = 2; byId('e1').y = 1;
  hover = byId('e1'); S.turn = 2;
  S.log = ['Serra holds the shrine (+4 HP)', 'Ivo draws on the Husk in the pines — cover priced in'];
} else if (scene === '3') { // mage nova telegraph on the pack
  sel = 'm'; mode = 'ability'; byId('m').x = 5; byId('m').y = 4; aoeCenter = [7, 3]; hover = byId('e3');
  byId('e1').x = 7; byId('e1').y = 2; byId('boss').hp = 41; S.turn = 3;
  S.log = ['Mira channels Ember Nova — 3×3 telegraph', 'Every dashed line is a promise: move, shield, or pay'];
} else if (scene === '4') { // boss endgame
  sel = 'k'; mode = 'attack'; S.turn = 6;
  byId('k').x = 7; byId('k').y = 3; byId('k').shield = 8; byId('k').hp = 19;
  byId('a').x = 4; byId('a').y = 1; byId('m').x = 4; byId('m').y = 5; byId('c').x = 5; byId('c').y = 4;
  byId('boss').hp = 11; byId('e2').hp = 0; byId('e5').hp = 0; byId('e3').hp = 6;
  hover = byId('boss');
  S.log = ['Bell Warden at 11 HP — Serra in range, shield up', 'Forecast: lethal on hit. End it before the toll.'];
}
render();
