// The matchmaker: friends who press "Online" a while apart must land in the same arena, even though the object that
// matches them is put to sleep (and loses its memory) in between.
import { Lobby } from '../server/worker.js';
let fails = 0; const ok = (c, what) => { if (!c) { fails++; console.log('FAIL', what); } };
const disk = new Map(), state = { storage: { get: async (k) => disk.get(k), put: async (k, v) => { disk.set(k, JSON.parse(JSON.stringify(v))); } } };
const ask = async (L, path, body = {}) => (await L.fetch(new Request('https://lobby' + path, { method: 'POST', body: JSON.stringify(body) }))).json();
let L = new Lobby(state, {}); const a = await ask(L, '/pick'); ok(a.ok && a.fresh && /^pub[a-z0-9]{7}$/.test(a.room), 'the first one opens an arena');
await ask(L, '/report', { room: a.room, n: 1 });
L = new Lobby(state, {});   // asleep and awake again: nothing in memory
const b = await ask(L, '/pick'); ok(b.room === a.room && !b.fresh, 'a friend who comes after the matchmaker slept is sent to the same arena');
L = new Lobby(state, {}); const st = await ask(L, '/stats'); ok(st.arenas.length === 1 && st.arenas[0].people === 2, 'and both are counted: ' + JSON.stringify(st.arenas));
await ask(L, '/report', { room: a.room, n: 0 }); L = new Lobby(state, {}); const c = await ask(L, '/pick'); ok(c.room === a.room || c.fresh, 'an arena everybody has left is not held against newcomers');
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
