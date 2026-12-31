// Runs AI duels with no graphics and prints the results (Phase 6 exit check: Ace beats Novice in
// most runs). Usage: npm run duel [-- runs]
import { runDuel } from '../src/ai/duel.js';

const runs = Number(process.argv[2] ?? 10);
// Same-type pairings test skill alone; mixed ones the types against each other.
const pairings = [['fw190a8', 'fw190a8'], ['p47d30', 'p47d30'], ['typhoon1b', 'typhoon1b'], ['bf109g6', 'bf109g6'], ['fw190a8', 'typhoon1b'], ['bf109g6', 'p47d30'], ['fw190a8', 'p47d30'], ['me262a1a', 'p38j25'], ['bf109g6', 'mosquitofb6']];
console.log(`AI duels, ${runs} runs each (head-on start, 3 km, 2,000 m, up to 300 s)\n`);
for (const [x, y] of pairings) {
  for (const [ax, ay, sa, sb] of [[y, x, 'Ace', 'Novice'], [y, x, 'Novice', 'Ace'], [y, x, 'Regular', 'Regular']]) {
    let wa = 0; let wb = 0; let none = 0; let time = 0;
    for (let k = 0; k < runs; k += 1) {
      const r = runDuel({ type: ax, skill: sa }, { type: ay, skill: sb }, { seed: k + 1, seconds: 300 });
      if (r.winner === 'a') wa += 1; else if (r.winner === 'b') wb += 1; else none += 1;
      time += r.time;
    }
    console.log(`${sa.padEnd(7)} ${ax.padEnd(12)} v ${sb.padEnd(7)} ${ay.padEnd(10)}: ${wa} - ${wb} (${none} undecided), mean ${Math.round(time / runs)} s`);
  }
}
