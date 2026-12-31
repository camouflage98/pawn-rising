// The lessons. A step has t (text), fen (position; without it the step goes on from the last one), cam: [square, zoom], and either
// do: a demonstration. Actions split by ';': mv e2e4 | show e2 | hl d5 e5 good (or move, bad) | wait 1 | tip WORDS | back (start position again)
// pic: a portrait from art/, when it isn't the lesson's own hero
// or go: a challenge. capture | promote | stars (with stars: [squares]) | at (with sq; from: only that piece counts) | safe (stop red's checkmate; sq: the move a hint shows) | mate (with in: number of moves)
// why: help after a wrong try. ok: words after solving. then: actions shown after solving.
import { load, sq, nm, side, moves, apply, inCheck } from './rules.js?v=29a27335';
export const LESSONS = [
{ n: 'The pawn', d: 'March, capture and rise', s: [
  { t: 'This is the pawn. It looks minor, but it can become the strongest piece on the board.', fen: '8/8/8/8/8/8/4P3/8 w', cam: ['e3', .5] },
  { t: 'Pawns march forward one square at a time. On its first move, a pawn may go two.', do: 'show e2;wait 1.4;mv e2e4;wait .4;mv e4e5' },
  { t: 'A pawn never goes back, and it can’t capture straight ahead. Anything in front blocks it.', fen: '8/8/4p3/4P3/8/8/8/8 w', cam: ['e5', .5], do: 'wait .5;hl e6 bad' },
  { t: 'Pawns capture diagonally, one square forward.', fen: '8/8/8/3n1r2/4P3/8/8/8 w', do: 'show e4;wait 1.6;mv e4d5' },
  { t: 'Your turn. Tap your pawn, then capture the red knight.', fen: '8/8/8/3n4/4P3/8/8/8 w', go: 'capture', why: 'Straight ahead doesn’t capture. Go diagonally.', ok: 'Clean hit.' },
  { t: 'Reach the far row and the pawn rises. It becomes a queen, rook, bishop or knight. Most players pick the queen.', fen: '8/4P3/8/8/8/8/8/8 w', cam: ['e7', .55], do: 'wait .6;mv e7e8' },
  { t: 'Mission: get your pawn to the far row. The red pieces won’t move, but one path is a dead end.', fen: '8/4p3/2rbp3/3np3/4P3/8/8/8 w', cam: ['d6', .68], go: 'promote', why: 'Dead end. The pawn is stuck, so try the other capture.', ok: 'Your pawn has risen.' }] },
{ n: 'The rook', d: 'Rule the straight lines', s: [
  { t: 'The rook moves in straight lines: forward, back or sideways, as far as it likes.', fen: '8/8/8/8/3R4/8/8/8 w', cam: ['d4', .7], do: 'show d4;wait 1.6;mv d4d7;wait .4;mv d7g7' },
  { t: 'It can’t jump. Your own pieces block it, but it can capture an enemy in its way.', fen: '8/8/3n4/8/1P1R4/8/8/8 w', do: 'show d4;wait 2;mv d4d6' },
  { t: 'Your turn. Collect all three stars. Your pawn blocks the short way, so plan a route.', fen: '8/8/8/8/1P6/8/8/1R6 w', cam: ['d4', .85], go: 'stars', stars: ['e2', 'e7', 'b7'], ok: 'All three.' },
  { t: 'Before you capture, look for guards. The red king protects one of these pieces. Take the other.', fen: '4k3/3n4/8/8/3R2b1/8/8/6K1 w', cam: ['d4', 1], go: 'at', sq: 'g4', why: 'Not that one. The king guards the knight, so look for a piece with no guard.', ok: 'A free piece.' },
  { t: 'Attack the king and he has to move. Whatever stands behind him falls. That’s a skewer.', fen: '4q3/8/8/4k3/8/8/8/R5K1 w', do: 'wait .8;mv a1e1;hl e5 e8 bad;wait 1.4;mv e5d6;wait .3;mv e1e8' },
  { t: 'Mission: find the skewer. Check the king, with the queen behind him.', fen: '8/8/8/q2k4/8/8/6P1/6KR w', go: 'at', sq: 'h5', why: 'Not that one. Attack along the row where the king and queen both stand.', ok: 'Skewer! The king moves, and the queen is yours.', then: 'hl d5 a5 bad;wait 1.2;mv d5d6;wait .3;mv h5a5' }] },
{ n: 'The bishop', d: 'Strike from far away', s: [
  { t: 'The bishop moves diagonally, as far as it likes.', fen: '8/8/8/8/3B4/8/8/8 w', cam: ['d4', .7], do: 'show d4;wait 1.6;mv d4g7;wait .4;mv g7e5' },
  { t: 'A bishop always stays on its color. That’s why you start with two: one for the light squares, one for the dark.', fen: '8/8/8/8/8/8/8/2B2B2 w', cam: ['d4', 1], do: 'wait .8;show c1;wait 2.2;show f1' },
  { t: 'Your turn. Collect all three stars.', fen: '8/8/8/8/8/8/8/2B5 w', go: 'stars', stars: ['h6', 'f8', 'b4'], ok: 'All three.' },
  { t: 'A pin freezes an enemy. This knight can’t move, because its king stands right behind it.', fen: '4k3/8/2n5/8/8/8/8/4KB2 w', do: 'wait .8;mv f1b5;hl c6 e8 bad' },
  { t: 'Your turn. Pin the red queen to her king, on a square your pawn protects.', fen: '6k1/6pp/8/3q4/8/1P6/6PP/5BK1 w', go: 'at', sq: 'c4', why: 'Not that one. Aim your bishop at the queen, with the king behind her.', ok: 'Pinned! She can’t get away.', then: 'hl d5 g8 bad;wait 1.2;mv d5c4;wait .3;mv b3c4' },
  { t: 'Mission: one move, two targets. Check the king and attack the rook.', fen: '8/1k6/8/8/8/5r2/B6K/8 w', go: 'at', sq: 'd5', why: 'Not that one. Which square points at both the king and the rook?', ok: 'Double attack! The king moves, and the rook is yours.', then: 'hl b7 f3 bad;wait 1.2;mv b7b6;wait .3;mv d5f3' }] },
{ n: 'The queen', d: 'Your strongest hero', s: [
  { t: 'The queen is your strongest piece. She moves straight or diagonally, as far as she likes.', fen: '8/8/8/8/3Q4/8/8/8 w', cam: ['d4', .7], do: 'show d4;wait 1.8;mv d4d7;wait .4;mv d7g4' },
  { t: 'Think of a rook and a bishop in one. But she can’t jump over others.', fen: '8/8/8/2PPP3/2PQP3/2P1P3/8/8 w', do: 'show d4;wait 1.8;mv d4d1' },
  { t: 'She’s worth nine pawns, so keep her safe. Here she grabs a guarded pawn, and she’s lost.', fen: '4k3/8/5p2/4p3/8/8/4Q3/4K3 w', cam: ['d4', 1], do: 'wait 1.2;mv e2e5;wait .4;mv f6e5' },
  { t: 'Your turn. Three red pieces are in reach. Take the one nobody protects.', fen: '4k3/3r4/8/1p6/n5b1/8/8/3Q2K1 w', go: 'at', sq: 'g4', why: 'Not that one. Look for the piece with no guard.', ok: 'Strong and safe.' },
  { t: 'Queens love double attacks. Find the square that checks the king and hits the rook.', fen: '4k2r/pp3p1p/8/Q7/8/8/5PPP/6K1 w', go: 'at', sq: 'e5', why: 'Not that one. She needs a straight line to the king and a diagonal to the rook.', ok: 'Two targets, one queen. The rook falls.', then: 'hl e8 h8 bad;wait 1.2;mv e8d7;wait .3;mv e5h8' },
  { t: 'Mission: trap the red king. Land right next to him, on a square your pawn protects.', fen: '5rk1/5p1p/5QpP/8/8/8/8/6K1 w', go: 'mate', in: 1, why: 'He still gets away. Your pawn guards one square right in front of him.', ok: 'Checkmate.' }] },
{ n: 'The king', d: 'Stay safe and castle', s: [
  { t: 'Protect your king. If he’s trapped, you lose. He moves one square in any direction.', fen: '8/8/8/8/3K4/8/8/8 w', cam: ['d4', .6], do: 'show d4;wait 2;mv d4e5' },
  { t: 'He can never step onto a square that’s under attack.', fen: '4r3/8/8/8/3K4/8/8/8 w', cam: ['d5', .75], do: 'wait .6;hl e3 e4 e5 bad;wait 1.2;show d4' },
  { t: 'He can fight, too. Your turn. This rook came too close, and nobody guards it. Take it.', fen: '4k3/8/8/8/8/8/4r3/4K3 w', cam: ['e3', .7], go: 'capture', why: 'He’s safe there, but you can do better. Capture the rook.', ok: 'The king strikes back.' },
  { t: 'Castling hides your king. He moves two squares toward a rook, and the rook jumps to his other side.', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ -', cam: ['e3', .75], do: 'wait 1.4;mv e1g1' },
  { t: 'You can castle if neither piece has moved and the path is empty. But not out of check, or through an attacked square.', fen: '4k3/8/8/8/8/8/PPPPPPPP/R3K2R w KQ -', do: 'hl e1 h1 good;wait 1.6;hl f1 g1 move' },
  { t: 'Your turn. Castle your king. Red attacks one side, so pick the safe one.', fen: '4kr2/8/8/8/8/8/PPPPP1PP/R3K2R w KQ -', cam: ['d4', 1], go: 'at', from: 'e1', sq: 'c1', why: 'That isn’t castling. Tap your king, then the square two steps toward the safe rook.', ok: 'Your king is safe.' },
  { t: 'Mission: lead your king to the star. Red guards some squares, so find the gap.', fen: '8/8/8/r3p3/8/4K3/8/8 w', go: 'stars', stars: ['e7'], ok: 'Through the gap.' }] },
{ n: 'The knight', d: 'Jump and attack two at once', s: [
  { t: 'The knight moves in an L: two squares straight, then one to the side.', fen: '8/8/8/8/3N4/8/8/8 w', cam: ['d5', .62], do: 'wait .4;hl d5 move;wait .5;hl d6 move;wait .5;hl e6 good;wait .8;mv d4e6' },
  { t: 'From the middle of the board it has eight squares to choose from.', fen: '8/8/8/8/3N4/8/8/8 w', cam: ['d4', .66], do: 'show d4' },
  { t: 'It’s the only piece that can jump over others. Walls don’t stop it.', fen: '8/8/8/2PPPr2/2PNP3/2PPP3/8/8 w', do: 'show d4;wait 1.5;mv d4f5' },
  { t: 'Your turn. Collect all three stars.', fen: '8/8/8/8/8/8/8/1N6 w', cam: ['d4', .85], go: 'stars', stars: ['c3', 'd5', 'f6'], ok: 'All three.' },
  { t: 'Now a real weapon: the fork. One jump attacks two pieces, and red can only save one.', fen: 'r3k3/8/8/3N4/8/8/8/4K3 w', cam: ['d6', .85], do: 'wait .8;mv d5c7;hl a8 e8 bad;wait 1.6;mv e8d7;wait .3;mv c7a8' },
  { t: 'Find the fork. In one jump, check the red king and attack the red queen.', fen: '2q3k1/5ppp/8/3N4/8/8/5PPP/6K1 w', cam: ['d4', 1], go: 'at', sq: 'e7', why: 'Not that one. Which square attacks both the king and the queen?', ok: 'Fork! The king has to move, so the queen falls.', then: 'hl g8 c8 bad;wait 1.2;mv g8f8;wait .3;mv e7c8' }] },
{ n: 'Checkmate', d: 'Trap the king and win', pic: 'red-king', s: [
  { t: 'The enemy king is your target. Attack him and that’s check: red must answer it right away.', fen: '4k3/8/8/8/8/8/8/R5K1 w', cam: ['d4', 1], do: 'wait .8;mv a1e1' },
  { t: 'If your own king is in check, there are three ways out: move away, block, or capture the attacker.', fen: '7k/8/8/4R3/2B5/8/8/4r1K1 w', cam: ['e3', .8], do: 'tip Move away;wait 1;mv g1g2;wait .8;back;tip Block;wait .6;mv c4f1;wait .8;back;tip Capture;wait .6;mv e5e1' },
  { t: 'No way out? That’s checkmate, and the game is won. Here the red king is trapped behind his own pawns.', fen: '6k1/5ppp/8/8/8/8/8/R5K1 w', cam: ['d4', 1], do: 'wait 1;mv a1a8;hl f8 h8 bad' },
  { t: 'Watch out for stalemate. If the king isn’t in check but has no legal move, it’s a draw. Nobody wins.', fen: 'k7/8/8/8/8/8/8/1Q4K1 w', do: 'wait 1;mv b1b6;hl a7 b7 b8 bad' },
  { t: 'Your turn. One rook already guards the row in front of the king. Finish him with the other.', fen: '3k4/7R/8/8/8/8/8/K5R1 w', go: 'mate', in: 1, why: 'Not mate yet. The king stands on the back row, so attack that row.', ok: 'Checkmate.' },
  { t: 'Now your king helps. Find checkmate with the queen.', fen: '6k1/8/6K1/8/8/8/8/Q7 w', go: 'mate', in: 1, why: 'Not mate yet. Your king covers the row in front of him. Attack the back row, or land right in front of him.', ok: 'Checkmate.' },
  { t: 'Final mission: checkmate in two moves. Red will fight back. Be ready to give up something big.', fen: '2rr2k1/5ppp/8/8/8/8/3Q1PPP/3R2K1 w', go: 'mate', in: 2, why: 'That lets red escape. What if your queen captures first?', ok: 'You gave up your queen to win the king. That’s a sacrifice.' }] },
{ n: 'Tactics', d: 'Clever tricks that win pieces', pic: 'red-knight', s: [
  { t: 'Tactics win pieces, so know what they’re worth. A pawn is one point. Knights and bishops are three, a rook is five, and the queen is nine.', fen: '8/8/8/8/1PNBRQ2/8/8/8 w', cam: ['d4', .7], do: 'hl b4 move;wait 1.2;hl c4 d4 move;wait 1.4;hl e4 move;wait 1.1;hl f4 good' },
  { t: 'Your turn. Both red pieces have a guard, so you’ll lose your knight. Make the trade that wins more.', fen: '6k1/1p3p2/2n1r3/8/3N4/8/5PPP/6K1 w', cam: ['d4', 1], go: 'at', sq: 'e6', why: 'Not that one. Give up three points to win five.', ok: 'Three points for five. Good trade.', then: 'wait .5;mv f7e6' },
  { t: 'Here’s a sneaky one: the discovered attack. One hero steps aside, and the hero behind it strikes.', fen: '4k3/8/8/1q6/4N3/8/5PPP/4R1K1 w', do: 'wait .8;mv e4c3;hl e8 b5 bad;wait 1.8;mv e8f8;wait .3;mv c3b5' },
  { t: 'Your turn. Your rook is aiming at the red king. Move your bishop out of the way, and attack the queen with it.', fen: '4k3/1p3ppp/q1p5/8/4B3/8/5PPP/4R1K1 w', go: 'at', sq: 'd3', why: 'Not that one. Which square lets your bishop hit the queen?', ok: 'Two attacks in one move. The queen falls.', then: 'hl e8 a6 bad;wait 1.2;mv e8f8;wait .3;mv d3a6' },
  { t: 'Is the piece you want protected? Take its guard first. The bishop loses its knight, and then it falls too.', fen: '6k1/5ppp/5n2/6B1/4b3/8/5PPP/4R1K1 w', do: 'hl e4 f6 bad;wait 2;mv g5f6;wait .4;mv g7f6;wait .3;mv e1e4' },
  { t: 'Your turn. You want the red bishop. Find its guard, and take that first.', fen: '1r4k1/1n3ppp/3b4/8/8/5B1P/5PP1/3R2K1 w', go: 'at', sq: 'b7', why: 'Not that one. The knight guards the bishop. Can you take the knight?', ok: 'The guard is gone.', then: 'wait .5;mv b8b7;wait .3;mv d1d6' },
  { t: 'Mission: your bishop pins a red pawn to the king, so that pawn can’t guard anything. Take the piece it left alone.', fen: '5rk1/5pp1/6n1/8/8/1B4Q1/5PPP/6K1 w', go: 'at', sq: 'g6', why: 'Not that one. The pawn in front of the king is frozen. What was it guarding?', ok: 'A free knight. Pinned heroes can’t fight back.' }] },
{ n: 'Strategy', d: 'Make a plan from start to finish', pic: 'red-queen', s: [
  { t: 'Every battle needs a plan. First, take the center. Heroes in the middle reach more of the board.', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -', cam: ['d4', 1], do: 'hl d4 e4 d5 e5 good;wait 2.2;mv e2e4' },
  { t: 'Next, wake up your army. Bring out knights and bishops early, and try not to move the same one twice.', do: 'mv e7e5;wait .2;mv g1f3;wait .2;mv b8c6;wait .2;mv f1c4;wait .2;mv f8c5' },
  { t: 'Then castle. Your king is safe, and your rook joins the battle.', do: 'wait .8;mv e1g1' },
  { t: 'Your turn. The red queen came out too early. Bring out a knight that attacks her.', fen: 'rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq -', go: 'at', from: 'b1', sq: 'c3', why: 'Not that one. Which knight can jump to a square that hits the queen?', ok: 'She has to run, and your army keeps growing.', then: 'hl d5 bad;wait 1.2;mv d5a5' },
  { t: 'Before every move, ask what red wants. Here the rook wants to land on your back row, and that’s checkmate. Stop it.', fen: '3r2k1/5ppp/8/8/N7/1P6/P4PPP/6K1 w', go: 'safe', sq: 'h3', why: 'The rook still gets you. Give your king a way out from behind his pawns.', ok: 'Safe. Always look for the threat first.' },
  { t: 'When you’re ahead, trade pieces. You’re a rook up here, so swap the queens and red has nothing left to fight with.', fen: '6k1/1p3pp1/2q4p/8/8/5Q2/5PPP/3R2K1 w', go: 'at', sq: 'c6', why: 'Keep it simple. Trade queens.', ok: 'Now your rook rules the board.', then: 'wait .4;mv b7c6;wait .3;mv d1d8;wait .3;mv g8h7' },
  { t: 'Mission: late in the game, pawns become heroes. One of yours has a clear road to the far row. Run before the red king catches it.', fen: '8/4kp1p/8/P7/8/8/5PPP/6K1 w', go: 'at', sq: 'a6', why: 'Too slow. The red king caught your runner. Every move counts, so push the pawn with no enemies in its way.', ok: 'Nobody can catch it.', then: 'wait .4;mv e7d7;mv a6a7;mv d7c7;mv a7a8' }] }];

export const mated = s => inCheck(s) && !moves(s).length;
// can the side to move force checkmate within n moves? returns the first move
export function mateIn(s, n) { for (const m of moves(s)) { const a = apply(s, m), r = moves(a); if (!r.length ? inCheck(a) : n > 1 && r.every(x => mateIn(apply(a, x), n - 1))) return m } }
// after a blue move: red has no checkmate on the next move
export const safe = s => !mateIn(s, 1);
// the next good move for a challenge; left: stars still to collect. Undefined when it can't be solved from here
export function solve(step, s, left = step.stars, n = step.in) {
  if (step.go === 'mate') return mateIn(s, n); if (step.go === 'capture') return moves(s).find(m => s.b[m.to]); if (step.go === 'at') return moves(s).find(m => nm(m.to) === step.sq && (!step.from || nm(m.f) === step.from)); if (step.go === 'safe') return moves(s).filter(m => safe(apply(s, m))).sort((a, b) => (nm(b.to) === step.sq) - (nm(a.to) === step.sq))[0];
  const q = [[s, (left || []).map(sq), null]], seen = new Set();
  while (q.length) {
    const [z, l, first] = q.shift(), k = z.b.map(x => x || '.').join('') + l; if (seen.has(k)) continue; seen.add(k);
    for (const m of moves(z)) { const f = first || m, r = l.filter(i => i !== m.to); if (step.go === 'stars' ? !r.length : m.pr) return f; q.push([{ ...apply(z, m), t: 'w', e: -1 }, r, f]) }
  }
}
export const findMove = (s, u) => { const z = { ...s, t: side(s.b[sq(u)]) }; return [z, moves(z, sq(u)).find(m => m.to === sq(u.slice(2)))] };
// work out where each step starts, and stop early if a lesson holds an illegal move
for (const L of LESSONS) { let s; for (const x of L.s) { if (x.fen) s = load(x.fen); x.start = s; for (const a of ((x.do || '') + ';' + (x.then || '')).split(';')) { if (a === 'back') s = x.start; if (a.startsWith('mv ') && !x.go) { const [z, m] = findMove(s, a.slice(3)); if (!m) throw Error('illegal ' + a + ' in ' + x.t); s = apply(z, m) } } } }
