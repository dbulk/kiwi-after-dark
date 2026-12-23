import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { FOODS, GRUB_POINTS, Game, TRAP_POINTS } from '../src/game.ts';
import { DIRECTIONS, type Direction, type Tile } from '../src/maze.ts';
import { MAPS, night } from '../src/nights.ts';
import { Cat, type Predator, type PredatorKind } from '../src/predators.ts';
import { seeded } from '../src/random.ts';
import { Walker } from '../src/walker.ts';

const DT = 1 / 240;

/** In the first maze, with any predators */
const first = (predators: PredatorKind[]): ReturnType<typeof night> => ({ ...night(1), predators });

/** Without the cat, unless a test is about it */
function begin (seed = 1): Game {
  const game = new Game(seeded(seed), first(['stoat', 'cat']));
  remove(game.predators[1]);
  return game;
}

function remove (predator: Predator): void {
  predator.trap();
  (predator as unknown as { away: number }).away = Infinity;
}

function run (game: Game, seconds: number): void {
  for (let i = 0; i < Math.round(seconds / DT); i++) {
    game.step(DT);
  }
}

/** Which way the nearest grub is */
function toGrub ({ maze, grubs }: Game, start: Tile): Direction | undefined {
  const wanted = new Set(grubs.map(({ x, y }) => `${x},${y}`));
  const seen = new Set([`${start.x},${start.y}`]);
  const waiting: Array<Tile & { first?: Direction }> = [start];
  for (const at of waiting) {
    if (wanted.has(`${at.x},${at.y}`)) {
      return at.first;
    }
    for (const way of maze.exits(at)) {
      const next = { x: at.x + DIRECTIONS[way].x, y: at.y + DIRECTIONS[way].y, first: at.first ?? way };
      if (!seen.has(`${next.x},${next.y}`)) {
        seen.add(`${next.x},${next.y}`);
        waiting.push(next);
      }
    }
  }
  return undefined;
}

/** Plans from the tile ahead, once for each tile */
function playOut (game: Game): void {
  let planned: Tile | undefined;
  for (let i = 0; i < 240 * 200 && !game.won; i++) {
    const { kiwi } = game; // a new one each time it's caught
    if (kiwi.tile !== planned || kiwi.direction === undefined) {
      planned = kiwi.tile;
      const { x, y } = kiwi.direction === undefined ? { x: 0, y: 0 } : DIRECTIONS[kiwi.direction];
      const way = toGrub(game, { x: planned.x + x, y: planned.y + y });
      if (way !== undefined) {
        game.turn(way);
      }
    }
    game.step(DT);
  }
}

test('the kiwi waits for a direction, then walks until bush stops it', () => {
  const game = begin();
  run(game, 0.5);
  assert.deepEqual(game.kiwi.tile, game.maze.kiwi);
  game.turn('left');
  run(game, 3);
  assert.deepEqual(game.kiwi.tile, { x: 1, y: 9 });
  assert.equal(game.kiwi.direction, undefined);
  assert.equal(game.kiwi.heading, 'left');
  assert.equal(game.score, 9 * GRUB_POINTS);
});

test('a turn pressed early is kept until the next corner', () => {
  const game = begin();
  game.turn('left');
  run(game, 0.3); // past the first tile
  game.turn('down'); // bush, until x is 7
  run(game, 1);
  assert.equal(game.kiwi.tile.x, 7);
  assert.ok(game.kiwi.y > 9);
  assert.equal(game.kiwi.heading, 'down');
  assert.equal(game.kiwi.side, 'left');
});

test('the kiwi can turn back between tiles, without jumping', () => {
  const game = begin();
  game.turn('left');
  run(game, 0.1);
  const { x } = game.kiwi;
  assert.ok(x > 9 && x < 10);
  game.turn('right');
  assert.ok(Math.abs(game.kiwi.x - x) < 1e-9);
  run(game, 0.05);
  assert.ok(game.kiwi.x > x);
});

/** Puts the stoat somewhere, standing still */
function placeStoat (game: Game, x: number, y: number): void {
  game.predators[0].walker = new Walker({ x, y });
}

test('the stoat keeps to the paths, and a seed always gives the same walk', () => {
  const walk = (seed: number): string[] => {
    const game = begin(seed);
    game.lives = 99;
    return Array.from({ length: 60 }, () => {
      run(game, 0.25);
      const { x, y } = game.predators[0].walker?.tile ?? game.maze.starts[0];
      assert.ok(game.maze.isOpen(x, y));
      return `${x},${y}`;
    });
  };
  assert.deepEqual(walk(1), walk(1));
  assert.notDeepEqual(walk(1), walk(2));
  assert.ok(new Set(walk(1)).size > 15);
});

test('the stoat follows the trail the way the kiwi went, round corners', () => {
  const game = begin();
  game.turn('left');
  run(game, 0.3);
  game.turn('up'); // at x 6
  run(game, 0.9);
  placeStoat(game, 9, 9); // on the trail
  run(game, 0.1);
  assert.equal(game.predators[0].alert, true);
  assert.equal(game.predators[0].walker?.direction, 'left');
  run(game, 0.75);
  assert.equal(game.predators[0].walker?.direction, 'up');
  assert.equal(game.predators[0].walker?.x, 6);
});

test('an old trail is too faint to follow', () => {
  const game = begin();
  game.turn('left');
  run(game, 2.1); // to the corner
  game.turn('down');
  game.predators[0].trap(); // gone for six seconds
  run(game, 5.5);
  placeStoat(game, 10, 9);
  run(game, 0.1);
  assert.equal(game.predators[0].alert, false);
});

test('being caught costs a life and starts both again, and the third ends it', () => {
  const game = begin();
  game.turn('left');
  run(game, 1);
  const { score } = game;
  assert.ok(score > 0);
  for (const event of ['caught', 'caught', 'over']) {
    placeStoat(game, game.kiwi.tile.x, game.kiwi.tile.y);
    game.kiwi = new Walker(game.kiwi.tile);
    assert.deepEqual(game.step(DT), [event]);
    if (event === 'caught') {
      assert.deepEqual(game.kiwi.tile, game.maze.kiwi);
      assert.deepEqual(game.predators[0].walker?.tile, game.maze.starts[0]);
      run(game, 1.6); // the fright
    }
  }
  assert.ok(game.over && !game.won);
  assert.equal(game.score, score);
});

/** Has the kiwi carry something into the first trap */
function bait (game: Game, kind: keyof typeof FOODS): Tile {
  const [{ tile }] = game.traps;
  game.kiwi = new Walker({ x: tile.x, y: tile.y - 1 });
  game.carrying = kind;
  game.turn('down');
  run(game, 0.3);
  return tile;
}

test('a trap does nothing until it has bait in it, then catches a predator, and another comes later', () => {
  const game = begin();
  const [trap] = game.traps;
  const { x, y } = trap.tile;
  placeStoat(game, 19, 11);
  game.kiwi = new Walker({ x, y: y - 1 });
  game.turn('down');
  run(game, 0.3);
  assert.equal(trap.state, 'idle');
  bait(game, 'egg');
  assert.equal(trap.state, 'armed');
  assert.equal(trap.bait, 'egg');
  assert.equal(game.carrying, undefined);
  placeStoat(game, x, y - 1);
  run(game, 0.35);
  assert.equal(trap.state, 'sprung');
  assert.equal(trap.bait, undefined);
  assert.equal(game.predators[0].walker, undefined);
  assert.ok(game.score >= TRAP_POINTS);
  run(game, 6);
  assert.notEqual(game.predators[0].walker, undefined);
  game.lives = 99;
  run(game, 8); // time stops for a fright
  assert.equal(trap.state, 'idle');
});

test('food turns up away from the kiwi, which can carry one and eat it', () => {
  const game = begin();
  placeStoat(game, 19, 11);
  game.lives = 99;
  run(game, 3.1);
  const { food } = game;
  assert.ok(food !== undefined);
  assert.ok(game.maze.isOpen(food.tile.x, food.tile.y));
  assert.deepEqual(game.eat(), []);
  game.food = { tile: { x: 9, y: 9 }, kind: 'pavlova' };
  game.kiwi = new Walker({ x: 10, y: 9 });
  game.turn('left');
  run(game, 0.3);
  assert.equal(game.carrying, 'pavlova');
  assert.equal(game.food, undefined);
  const { score } = game;
  assert.deepEqual(game.eat(), ['eaten']);
  assert.equal(game.score, score + FOODS.pavlova.points);
  assert.equal(game.carrying, undefined);
});

test('only two pieces of food turn up for each predator in a night', () => {
  for (const number of [1, 3]) {
    const game = new Game(seeded(1), night(number));
    game.predators.forEach(remove);
    let eaten = 0;
    for (let i = 0; i < 40; i++) {
      run(game, 6.1);
      if (game.food !== undefined) {
        game.carrying = game.food.kind;
        game.food = undefined;
        eaten += game.eat().length;
      }
    }
    assert.equal(eaten, game.predators.length * 2);
  }
});

test('bait draws only the predators that like it, and pavlova draws them from further away', () => {
  const lured = (food: keyof typeof FOODS, index: number, from: Tile): boolean => {
    const game = new Game(seeded(1), first(['stoat', 'cat']));
    game.predators.forEach((predator, i) => {
      if (i === index) {
        predator.walker = new Walker(from);
      } else {
        remove(predator);
      }
    });
    const [trap] = game.traps;
    trap.state = 'armed';
    trap.bait = food;
    return game['lure'](game.predators[index].kind, from) !== undefined;
  };
  const near = { x: 1, y: 3 };
  const far = { x: 19, y: 11 };
  assert.deepEqual([lured('egg', 0, near), lured('egg', 1, near)], [true, false]);
  assert.deepEqual([lured('fish', 0, near), lured('fish', 1, near)], [false, true]);
  assert.deepEqual([lured('pavlova', 0, far), lured('pavlova', 1, far), lured('egg', 0, far)], [true, true, false]);
});

test('the stoat walks through a trap baited for the cat, even on the trail', () => {
  const game = begin();
  const { x, y } = bait(game, 'fish');
  placeStoat(game, x, y - 1);
  run(game, 0.5);
  assert.ok((game.predators[0].walker?.y ?? 0) > y);
  assert.equal(game.traps[0].bait, 'fish');
});

test('the stoat goes to bait it can smell, and is caught', () => {
  const game = begin();
  const { x, y } = bait(game, 'egg');
  game.turn('down');
  placeStoat(game, 1, y - 1); // nowhere near the trail
  run(game, 1.6);
  assert.equal(game.traps[0].state, 'sprung');
  assert.equal(game.predators[0].walker, undefined);
  assert.ok(game.kiwi.x !== x || game.kiwi.y > y);
});

/** With only the cat, on the bottom path */
function withCat (x: number): { game: Game, cat: Cat } {
  const game = new Game(seeded(1), first(['stoat', 'cat']));
  const [stoat, cat] = game.predators;
  assert.ok(cat instanceof Cat);
  remove(stoat);
  cat.walker = new Walker({ x, y: 11 });
  return { game, cat };
}

test('the cat crouches when it sees the kiwi, then sprints straight, and has to rest', () => {
  const { game, cat } = withCat(3);
  game.kiwi = new Walker({ x: 9, y: 11 });
  assert.deepEqual(game.step(DT), ['spotted']);
  assert.equal(cat.mood, 'crouch');
  run(game, 0.6);
  assert.equal(cat.walker?.x, 3);
  assert.equal(cat.low, 1);
  game.kiwi = new Walker({ x: 10, y: 9 }); // out of the way
  run(game, 0.5);
  assert.equal(cat.mood, 'sprint');
  assert.ok((cat.walker?.x ?? 0) > 5);
  run(game, 1.5);
  assert.equal(cat.mood, 'rest');
  assert.deepEqual(cat.walker?.tile, { x: 14, y: 11 });
});

test('the cat catches a kiwi that stays in its way', () => {
  const { game } = withCat(3);
  game.kiwi = new Walker({ x: 9, y: 11 });
  run(game, 1.7);
  assert.equal(game.lives, 2);
  assert.equal(game.caughtBy, 'cat');
});

test('the cat sees no further than eight tiles, or through bush', () => {
  const { game, cat } = withCat(1);
  game.kiwi = new Walker({ x: 10, y: 11 });
  game.step(DT);
  assert.equal(cat.mood, 'prowl');
  assert.equal(game.maze.look({ x: 1, y: 1 }, { x: 8, y: 1 }, 8), undefined);
  assert.equal(game.maze.look({ x: 1, y: 11 }, { x: 9, y: 11 }, 8), 'right');
});

test('the possum and the ferret keep to the paths, and only the ferret gets all over the maze', () => {
  const game = new Game(seeded(1), first(['possum', 'ferret']));
  const seen = game.predators.map(() => new Set<string>());
  for (let i = 0; i < 240 * 60; i++) {
    game.lives = 99;
    game.step(DT);
    game.predators.forEach(({ walker }, j) => {
      assert.ok(walker !== undefined && game.maze.isOpen(walker.tile.x, walker.tile.y));
      seen[j].add(`${walker.tile.x},${walker.tile.y}`);
    });
  }
  assert.ok(seen[0].size > 15);
  assert.ok(seen[1].size > seen[0].size);
});

test('the possum is caught with kiwifruit and the ferret with a pie, and only their food turns up', () => {
  for (const [index, food] of (['kiwifruit', 'pie'] as const).entries()) {
    const game = new Game(seeded(1), first(['possum', 'ferret']));
    remove(game.predators[1 - index]);
    const { x, y } = bait(game, food);
    game.turn('down');
    game.predators[index].walker = new Walker({ x: 1, y: y - 1 });
    run(game, 3);
    assert.equal(game.traps.find(({ tile }) => tile.x === x && tile.y === y)?.state, 'sprung');
    assert.equal(game.predators[index].walker, undefined);
  }
  const kinds = new Set(Array.from({ length: 40 }, (_, seed) => {
    const game = new Game(seeded(seed), first(['possum', 'ferret']));
    game.predators.forEach(remove);
    run(game, 3.1);
    return game.food?.kind;
  }));
  assert.deepEqual([...kinds].sort(), ['kiwifruit', 'pavlova', 'pie']);
});

test('every maze can be finished, and a night is worth far less than the public limit', () => {
  const { boards: { main } } = JSON.parse(readFileSync(new URL('../src/public/scores.json', import.meta.url), 'utf8')) as { boards: { main: { most: number } } };
  for (const number of MAPS.keys()) {
    const tonight = night(number + 1);
    const map = tonight.map.replace(/B/g, '#'); // it doesn't know about burrows, and no grub is in one
    const game = new Game(seeded(1), { ...tonight, map }, { score: 0, lives: 9999 });
    if (number > 0) {
      game.predators.forEach(remove); // it pays them no attention, and can get stuck once it's been caught
    }
    playOut(game);
    assert.ok(game.won, `night ${number + 1}`);
    assert.deepEqual(game.step(1), []);
    assert.ok(game.score >= game.maze.grubs.length * GRUB_POINTS && game.score < main.most / 10);
  }
});

test('the score and lives carry over to the next night', () => {
  const game = new Game(seeded(1), night(2), { score: 1230, lives: 1 });
  assert.deepEqual([game.score, game.lives], [1230, 1]);
});

test('a stoat on the trail is slower than the kiwi, however late the night and however often it was trapped', () => {
  const game = new Game(seeded(1), { ...night(99), map: MAPS[0], predators: ['stoat'] });
  const [stoat] = game.predators;
  for (let i = 0; i < 9; i++) {
    stoat.trap();
  }
  game.turn('left');
  run(game, 1);
  placeStoat(game, 9, 9);
  run(game, 0.5);
  assert.equal(stoat.alert, true);
  assert.ok((stoat.walker?.distance ?? 9) < 0.5 * 4.5);
});

test('the second of each predator starts in another corner from the first, and a trap catches only one', () => {
  const game = new Game(seeded(1), night(14));
  const { predators } = game;
  assert.equal(predators.length, 8);
  for (let i = 0; i < 4; i++) {
    assert.equal(predators[i].kind, predators[i + 4].kind);
    assert.notDeepEqual(predators[i].walker?.tile, predators[i + 4].walker?.tile);
  }
  const [trap] = game.traps;
  predators.filter(({ kind }) => kind !== 'stoat').forEach(remove);
  trap.state = 'armed';
  trap.bait = 'egg';
  const stoats = predators.filter(({ kind }) => kind === 'stoat');
  const { x, y } = trap.tile;
  stoats.forEach((stoat) => { stoat.walker = new Walker({ x, y: y - 1 }); });
  game.kiwi = new Walker({ x: 1, y: 11 });
  run(game, 0.4);
  assert.equal(stoats.filter(({ walker }) => walker === undefined).length, 1);
});

test('the kiwi goes in one burrow and straight out of the other, both ways, in every maze', () => {
  for (const map of MAPS) {
    for (const from of [0, 1]) {
      const game = new Game(seeded(1), { ...night(5), map });
      game.predators.forEach(remove);
      const { maze } = game;
      const [out] = maze.exits(maze.burrows[1 - from]);
      const [exit] = maze.exits(maze.burrows[from]);
      const beside = { x: maze.burrows[from].x + DIRECTIONS[exit].x, y: maze.burrows[from].y + DIRECTIONS[exit].y };
      game.kiwi = new Walker(beside);
      game.turn(DIRECTIONS[exit].opposite);
      let used = 0;
      for (let i = 0; i < 0.35 / DT; i++) {
        used += game.step(DT).filter((event) => event === 'burrow').length;
      }
      assert.equal(used, 1);
      assert.equal(game.kiwi.direction, out);
      assert.equal(out, DIRECTIONS[exit].opposite); // still going the same way
      assert.deepEqual(game.kiwi.tile, maze.burrows[1 - from]);
      run(game, 0.2);
      assert.ok(maze.isOpen(game.kiwi.tile.x, game.kiwi.tile.y));
    }
  }
});

test('the stoat loses the trail at a burrow, and never goes in', () => {
  const game = new Game(seeded(1), { ...night(5), map: MAPS[0], predators: ['stoat'] });
  const [stoat] = game.predators;
  game.kiwi = new Walker({ x: 3, y: 6 });
  stoat.walker = new Walker({ x: 5, y: 7 });
  game.turn('left');
  run(game, 0.8); // in at the left, and out at the right
  assert.ok(game.kiwi.x > 18);
  stoat.walker = new Walker({ x: 2, y: 6 });
  for (let i = 0; i < 240 * 8; i++) {
    game.step(DT);
    assert.ok(game.maze.isOpen(stoat.walker.tile.x, stoat.walker.tile.y));
  }
  assert.equal(stoat.alert, false);
});
