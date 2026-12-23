import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { GRUB_POINTS, Game } from '../src/game.ts';
import { DIRECTIONS, type Direction, type Tile } from '../src/maze.ts';
import { seeded } from '../src/random.ts';

const DT = 1 / 240;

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
  const { kiwi } = game;
  let planned: Tile | undefined;
  for (let i = 0; i < 240 * 200 && !game.won; i++) {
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
  const game = new Game(seeded(1));
  run(game, 0.5);
  assert.deepEqual(game.kiwi.tile, game.maze.kiwi);
  game.turn('left');
  run(game, 3);
  assert.deepEqual(game.kiwi.tile, { x: 1, y: 12 });
  assert.equal(game.kiwi.direction, undefined);
  assert.equal(game.kiwi.heading, 'left');
  assert.equal(game.score, 6 * GRUB_POINTS);
});

test('a turn pressed early is kept until the next corner', () => {
  const game = new Game(seeded(1));
  game.turn('left');
  run(game, 0.3); // past the first tile
  game.turn('down'); // bush, until x is 4
  run(game, 1);
  assert.equal(game.kiwi.tile.x, 4);
  assert.ok(game.kiwi.y > 12);
  assert.equal(game.kiwi.heading, 'down');
  assert.equal(game.kiwi.side, 'left');
});

test('the kiwi can turn back between tiles, without jumping', () => {
  const game = new Game(seeded(1));
  game.turn('left');
  run(game, 0.1);
  const { x } = game.kiwi;
  assert.ok(x > 6 && x < 7);
  game.turn('right');
  assert.ok(Math.abs(game.kiwi.x - x) < 1e-9);
  run(game, 0.05);
  assert.ok(game.kiwi.x > x);
});

test('the stoat keeps to the paths, and a seed always gives the same walk', () => {
  const walk = (seed: number): string[] => {
    const game = new Game(seeded(seed));
    return Array.from({ length: 60 }, () => {
      run(game, 0.25);
      const { x, y } = game.stoat.tile;
      assert.ok(game.maze.isOpen(x, y));
      return `${x},${y}`;
    });
  };
  assert.deepEqual(walk(1), walk(1));
  assert.notDeepEqual(walk(1), walk(2));
  assert.ok(new Set(walk(1)).size > 15);
});

test('eating every grub wins, within the limits for public scores', () => {
  const game = new Game(seeded(1));
  playOut(game);
  assert.ok(game.won);
  assert.deepEqual(game.step(1), []);
  const { boards: { main } } = JSON.parse(readFileSync(new URL('../src/public/scores.json', import.meta.url), 'utf8')) as { boards: { main: { most: number } } };
  assert.equal(game.score, main.most);
});
