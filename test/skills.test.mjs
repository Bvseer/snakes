// obstacles on the arena and the six skills: the rules, what a phone is told, and how the bots cope
import * as G from '../sim.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
// a snake lying straight, head at (x, z), looking along a
const lay = (s, x, z, a, L) => { s.tr = []; s.n = 0; s.L = L; for (let k = Math.ceil(L); k >= 0; k--) G.addHead(s, x - Math.cos(a)*k*G.SEG, z - Math.sin(a)*k*G.SEG); s.a = s.ta = a; s.turn = 0; };
const duel = (ob) => { const S = G.newGame(4, { round: true, ob: ob || [] }); S.tm = 0.05; const A = G.addSnake(S, 'a', 'A', false), B = G.addSnake(S, 'b', 'B', false); return [S, A, B]; };

// the layout: the same for the same seed, well spaced, a clear lane along the edge
{ const a = G.rocks(42, G.RE), b = G.rocks(42, G.RE), c = G.rocks(43, G.RE); ok(JSON.stringify(a) === JSON.stringify(b), 'same seed, same obstacles'); ok(JSON.stringify(a) !== JSON.stringify(c), 'another seed, another layout');
  let gap = 1e9, edge = 1e9; for (const o of a) { edge = Math.min(edge, G.RE - Math.max(Math.hypot(o[0], o[1]), Math.hypot(o[2], o[3])) - o[4]); for (const p of a) if (p !== o) for (let k = 0; k <= 16; k++) gap = Math.min(gap, G.dOb(p, o[0] + (o[2] - o[0])*k/16, o[1] + (o[3] - o[1])*k/16) - o[4]); }
  console.log('obstacles', a.length, '(pillars', a.filter((o) => o[0] === o[2] && o[1] === o[3]).length + ', walls', a.filter((o) => o[0] !== o[2] || o[1] !== o[3]).length + ') | narrowest gap', gap.toFixed(1), '| lane along the edge', edge.toFixed(1));
  ok(a.length >= 28, 'enough obstacles'); ok(gap > 7, 'a wide way between any two'); ok(edge > 6, 'a lane along the edge'); }

// a head into a pillar: gone, and said to be an obstacle; a newborn or a shielded one goes through
{ const [S, A, B] = duel([[10, 0, 10, 0, 2]]); lay(A, 6, 0, 0, 20); lay(B, -20, 20, Math.PI, 20); let how = -1;
  for (let i = 0; i < 20 && A.alive; i++) { G.step(S); for (const e of S.ev) if (e.t === 'die' && e.i === A.i) how = e.w; }
  ok(!A.alive && how === 1, 'runs into a pillar'); ok(A.x > 7.5 && A.x < 8.1, 'at its edge, not before (the pillar starts at 8): ' + A.x); }
{ const [S, A, B] = duel([[10, 0, 10, 0, 2]]); lay(A, 6, 0, 0, 20); lay(B, -20, 20, Math.PI, 20); A.sk = [G.SHIELD]; ok(G.useSkill(S, 'a', 0) === G.SHIELD, 'shield used'); for (let i = 0; i < 25; i++) G.step(S); ok(A.alive && A.x > 13, 'a shield carries through a pillar'); }
{ const [S, A, B] = duel([[10, 0, 14, 0, 0.9]]); lay(A, 12, -5, Math.PI/2, 20); lay(B, -20, 20, Math.PI, 20); for (let i = 0; i < 20; i++) G.step(S); ok(!A.alive, 'runs into the side of a wall'); }

// nitro: faster than a dash, costs no length
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 30); lay(B, -20, 20, Math.PI, 20); A.sk = [G.NITRO]; G.useSkill(S, 'a', 0); const x0 = A.x, L0 = A.L; for (let i = 0; i < 20; i++) G.step(S);
  ok(Math.abs(A.x - x0 - G.VN) < 0.3, 'a second of nitro: ' + (A.x - x0).toFixed(1)); ok(A.L >= L0, 'no length lost'); ok(G.snap(S).sn[A.i][5] & 8, 'the phone is told'); for (let i = 0; i < 60; i++) G.step(S); ok(!(G.snap(S).sn[A.i][5] & 8), 'and it ends'); }

// a shot: cuts the tail where it lands; the piece becomes food; an obstacle stops it; right behind the head it is a kill
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 20); lay(B, 12, 8, Math.PI/2, 60); A.sk = [G.SHOT]; G.useSkill(S, 'a', 0); let cut = null, food0 = S.food.length;
  B.ta = B.a; A.ta = Math.PI; A.a = Math.PI; for (let i = 0; i < 12 && !cut; i++) { G.step(S); cut = S.ev.find((e) => e.t === 'cut') || null; }
  ok(cut && cut.i === B.i && cut.by === A.i, 'the shot cuts the one it meets'); ok(B.alive && B.L < 40 && B.L >= G.LMIN, 'the tail is gone: ' + B.L); ok(S.food.length > food0 + 8, 'and lies there as food'); ok(S.ev.some((e) => e.t === 'shx' && e.h === 1), 'the phone is told where it landed');
  G.step(S); ok(B.tr.length === Math.ceil(B.L), 'the body is as long as its length says'); }
{ const [S, A, B] = duel([[6, 0, 6, 0, 1.5]]); lay(A, 0, 0, 0, 20); lay(B, 12, 8, Math.PI/2, 60); A.sk = [G.SHOT]; G.useSkill(S, 'a', 0); A.a = A.ta = Math.PI; const L = B.L; let end = null; for (let i = 0; i < 12; i++) { G.step(S); end = end || S.ev.find((e) => e.t === 'shx'); }
  ok(end && end.h === 0 && B.L >= L - 0.01, 'an obstacle stops a shot'); }
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 20); lay(B, 12, -1.6, Math.PI/2, 60); A.sk = [G.SHOT]; G.useSkill(S, 'a', 0); A.a = A.ta = Math.PI; let d = null; for (let i = 0; i < 12 && !d; i++) { B.x = 12; G.step(S); d = S.ev.find((e) => e.t === 'die' && e.i === B.i); }
  ok(d && d.w === 3 && d.by === A.i && A.kills === 1, 'a shot right behind the head takes the snake'); }
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 20); lay(B, 12, 8, Math.PI/2, 60); B.sh = 99; A.sk = [G.SHOT]; G.useSkill(S, 'a', 0); A.a = A.ta = Math.PI; for (let i = 0; i < 12; i++) G.step(S); ok(B.L >= 59, 'a shield stops a shot'); }

// a mine: the one who dropped it is safe, the one who follows is not
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 20); lay(B, -14, 0, 0, 20); A.sk = [G.MINE]; G.useSkill(S, 'a', 0); let d = null, told = false; for (let i = 0; i < 60 && !d; i++) { G.step(S); told = told || S.ev.some((e) => e.t === 'sk' && e.k === G.MINE && e.id > 0); d = S.ev.find((e) => e.t === 'die'); }
  ok(told, 'the phone is told about the mine'); ok(d && d.i === B.i && d.w === 2 && d.by === A.i && A.alive, 'the follower drives onto it'); ok(S.mines.length === 0 && S.ev.some((e) => e.t === 'mx' && e.b === 1), 'and it is gone'); }
// freeze: those near crawl, the caster does not
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 20); lay(B, 0, 6, 0, 20); A.sk = [G.FREEZE]; G.useSkill(S, 'a', 0); const ax = A.x, bx = B.x; for (let i = 0; i < 20; i++) G.step(S);
  ok(Math.abs(A.x - ax - G.V) < 0.2 && Math.abs(B.x - bx - G.V*G.SLOWK) < 0.2, 'frozen: ' + (B.x - bx).toFixed(1) + ' against ' + (A.x - ax).toFixed(1)); ok(G.snap(S).sn[B.i][5] & 32, 'the phone is told'); }
// a magnet: food from far to the side is eaten
{ const [S, A, B] = duel(); lay(A, 0, 0, 0, 20); lay(B, -20, 20, Math.PI, 20); S.food.length = 0; S.food.push([901, 3, 5, 2, -1]); G.step(S); ok(A.L === 20, 'too far without a magnet'); A.sk = [G.MAGNET]; G.useSkill(S, 'a', 0); G.step(S); G.step(S); ok(A.L >= 22, 'eaten with one: ' + A.L); }
// picking up: into a free slot, three at most, and the phone hears what is in them
{ const S = G.newGame(11, { ob: [] }); const A = G.spawnHuman(S, 'a', 'A'); lay(A, 0, 0, 0, 20); S.items.length = 0; for (let k = 0; k < 4; k++) S.items.push([900 + k, 2 + k*2.5, 0, k + 1]); const M = G.mirror(); G.apply(M, JSON.parse(JSON.stringify(G.snap(S, true))));
  ok(M.items.size === 4, 'the phone sees the pick-ups'); for (let i = 0; i < 40; i++) { G.step(S); G.apply(M, JSON.parse(JSON.stringify(G.snap(S, false)))); }
  ok(A.sk.join() === '1,2,3', 'three picked up in turn: ' + A.sk.join()); ok(S.items.some((t) => t[0] === 903), 'the fourth is left lying'); ok(M.sn[A.i].skp === (1 | 2 << 3 | 3 << 6), 'the phone knows the slots'); ok(!M.items.has(900) && M.items.has(903), 'and what is left on the floor');
  G.useSkill(S, 'a', 1); ok(A.sk.join() === '1,3', 'using the middle one leaves the other two'); }

// four minutes of the real arena: bots among obstacles and skills, a phone following along
{ const S = G.newGame(42); G.fillBots(S); const M = G.mirror(); G.apply(M, JSON.parse(JSON.stringify(G.snap(S, true)))); ok(M.ob.length === S.ob.length && M.ob.length > 20, 'the phone gets the obstacles');
  const how = [0, 0, 0, 0], used = [0, 0, 0, 0, 0, 0, 0]; let drift = 0, bytes = 0, maxB = 0, cuts = 0, got = 0, inRock = 0; const t0 = performance.now(), N = 20*240;
  for (let t = 1; t <= N; t++) { G.step(S); const js = JSON.stringify(G.snap(S, t % 200 === 0)); bytes += js.length; if (t % 200) maxB = Math.max(maxB, js.length); G.apply(M, JSON.parse(js));
    for (const e of S.ev) { if (e.t === 'die') how[e.w]++; if (e.t === 'sk') used[e.k]++; if (e.t === 'cut') cuts++; if (e.t === 'got') got++; }
    for (const f of S.food) if (G.rockAt(S, f[1], f[2], 0.3)) inRock++;
    if (M.items.size !== S.items.length || S.items.some((it) => !M.items.has(it[0])) || M.mines.size !== S.mines.length) drift++;
    for (const s of S.sn) { if (!s.alive) continue; const m = M.sn[s.i]; if (!m || m.tr.length !== s.tr.length || m.tr.some((p, k) => p[0] !== s.tr[k][0] || p[1] !== s.tr[k][1]) || (m.skp | 0) !== (s.sk[0] | (s.sk[1] || 0) << 3 | (s.sk[2] || 0) << 6)) drift++; } }
  const all = how[0] + how[1] + how[2] + how[3];
  console.log('4 min of bots: deaths', all, '| bodies and wall', how[0], '| obstacles', how[1], '| mines', how[2], '| shots', how[3], '| tails cut', cuts, '| picked up', got, '| used', used.slice(1).join(' '), '| items lying', S.items.length, '| avg', Math.round(bytes/N), 'B/tick, max', maxB, '| sim', ((performance.now() - t0)/N).toFixed(2), 'ms/tick | phone drift', drift);
  ok(drift === 0, 'the phone stays identical'); ok(how[1] <= all*0.25, 'bots mostly keep off the obstacles'); ok(got > 20 && used.slice(1).every((n) => n > 0), 'bots pick skills up and use every kind'); ok(inRock === 0, 'no food inside an obstacle'); ok(S.items.length >= G.ITEMS - 4, 'pick-ups keep coming'); }
console.log(fails ? fails + ' FAILED' : 'skills ok'); if (fails) process.exitCode = 1;
