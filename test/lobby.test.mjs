// The matchmaker: friends who press "Online" a while apart must land in the same arena, even though the object that
// matches them is put to sleep (and loses its memory) in between.
import { Lobby } from '../server/worker.js';
let fails = 0; const ok = (c, what) => { if (!c) { fails++; console.log('FAIL', what); } };
const disk = new Map(), copy = (v) => JSON.parse(JSON.stringify(v)), state = { storage: { get: async (k) => Array.isArray(k) ? new Map(k.filter((x) => disk.has(x)).map((x) => [x, copy(disk.get(x))])) : disk.has(k) ? copy(disk.get(k)) : undefined, put: async (k, v) => { if (typeof k === 'string') disk.set(k, copy(v)); else for (const x in k) disk.set(x, copy(k[x])); } } };
const ask = async (L, path, body = {}) => (await L.fetch(new Request('https://lobby' + path, { method: 'POST', body: JSON.stringify(body) }))).json();
let L = new Lobby(state, {}); const a = await ask(L, '/pick'); ok(a.ok && a.fresh && /^pub[a-z0-9]{7}$/.test(a.room), 'the first one opens an arena');
await ask(L, '/report', { room: a.room, n: 1 });
L = new Lobby(state, {});   // asleep and awake again: nothing in memory
const b = await ask(L, '/pick'); ok(b.room === a.room && !b.fresh, 'a friend who comes after the matchmaker slept is sent to the same arena');
L = new Lobby(state, {}); const st = await ask(L, '/stats'); ok(st.arenas.length === 1 && st.arenas[0].people === 2, 'and both are counted: ' + JSON.stringify(st.arenas));
await ask(L, '/report', { room: a.room, n: 0 }); L = new Lobby(state, {}); const c = await ask(L, '/pick'); ok(c.room === a.room || c.fresh, 'an arena everybody has left is not held against newcomers');
// a friend goes to a friend, not to the biggest crowd
disk.clear(); L = new Lobby(state, {});
await ask(L, '/report', { room: 'r_private1', n: 2, ids: ['basir', 'vasya'] });   // they once played together in a chat's room
await ask(L, '/report', { room: 'pubaaaaaaa', n: 9, ids: ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9'] }); await ask(L, '/report', { room: 'pubbbbbbbb', n: 1, ids: ['basir'] });   // hours later: a crowd of strangers, and Basir alone
L = new Lobby(state, {}); let v = await ask(L, '/pick', { uid: 'vasya' }); ok(v.room === 'pubbbbbbbb' && v.pal, 'the friend is sent to the friend, though another arena is fuller: ' + v.room);
let x = await ask(L, '/pick', { uid: 'stranger' }); ok(x.room === 'pubaaaaaaa' && !x.pal, 'a stranger still goes where the crowd is');
ok((await ask(L, '/stats')).arenas.length === 2 && !disk.has('rooms') === false && !(await state.storage.get('rooms')).some(([id]) => id === 'r_private1'), 'a private room is never offered as an arena');
await ask(L, '/report', { room: 'pubbbbbbbb', n: 22, ids: ['basir'].concat(Array.from({ length: 21 }, (_, i) => 'z' + i)) }); v = await ask(L, '/pick', { uid: 'vasya' }); ok(v.room !== 'pubbbbbbbb', 'unless the friend\'s arena is full');
await ask(L, '/report', { room: 'pubcccccccc', n: 2, ids: ['vasya', 'petya'] }); ok(disk.get('m:vasya')[0] === 'petya' && disk.get('m:vasya').includes('basir') && disk.get('m:petya')[0] === 'vasya', 'who played with whom is remembered, the latest first');
console.log(fails ? fails + ' FAILED' : 'all ok'); process.exit(fails ? 1 : 0);
