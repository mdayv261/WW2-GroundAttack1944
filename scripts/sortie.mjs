// Runs AI sorties with no graphics and prints the results (Phase 6 part B; D65): fighter-bombers
// attacking a target alone (how close their bombs and rockets fall, by skill), then against
// interceptors (how often they hit the target, jettison, or are shot down). Usage: npm run sortie [-- runs]
import { runSortie } from '../src/ai/sortie.js';

const runs = Number(process.argv[2] ?? 6);
console.log(`AI sorties, ${runs} runs each (attack from 12 km at 2,000 m)\n`);
console.log('Attack alone: median distance of bombs and rockets from the aim point, and share within 30 m');
for (const [type, loadout] of [['p47d30', 'bombs500'], ['typhoon1b', 'rockets'], ['typhoon1b', 'bombs500'], ['mosquitofb6', 'bombs4']]) {
  for (const skill of ['Novice', 'Regular', 'Ace']) {
    const all = [];
    for (let seed = 1; seed <= runs; seed += 1) all.push(...runSortie([{ type, skill, loadout }], [], { seed, seconds: 240 }).impacts);
    all.sort((a, b) => a - b);
    const median = all[Math.floor(all.length / 2)] ?? NaN;
    console.log(`  ${skill.padEnd(7)} ${type.padEnd(11)} ${loadout.padEnd(9)}: median ${median.toFixed(0)} m, ${Math.round((100 * all.filter((d) => d < 30).length) / Math.max(1, all.length))}% within 30 m`);
  }
}
console.log('\nAgainst an interceptor: attacks on target, attackers jettisoning, attackers and interceptors down');
const cases = [
  [['typhoon1b', 'rockets', 'Novice'], ['fw190a8', 'Ace']], [['typhoon1b', 'rockets', 'Ace'], ['fw190a8', 'Novice']],
  [['p47d30', 'bombs500', 'Regular'], ['bf109g6', 'Regular']], [['typhoon1b', 'rockets', 'Novice'], ['me262a1a', 'Ace']],
  [['typhoon1b', 'rockets', 'Regular'], ['me262a1a', 'Regular']],
];
for (const [[at, lo, as], [it, is]] of cases) {
  const t = { on: 0, jettisoned: 0, attackersDown: 0, interceptorsDown: 0 };
  for (let seed = 1; seed <= runs; seed += 1) {
    const r = runSortie([{ type: at, loadout: lo, skill: as }], [{ type: it, skill: is }], { seed, seconds: 300 });
    t.on += r.onTarget > 0 ? 1 : 0; t.jettisoned += r.jettisoned; t.attackersDown += r.attackersDown; t.interceptorsDown += r.interceptorsDown;
  }
  console.log(`  ${as} ${at} (${lo}) v ${is} ${it}: on target ${t.on}, jettisoned ${t.jettisoned}, attacker down ${t.attackersDown}, interceptor down ${t.interceptorsDown} (of ${runs})`);
}
