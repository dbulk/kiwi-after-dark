import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIRECTIONS, Maze, TURNED, type Direction } from '../src/maze.ts';
import { MAPS, night } from '../src/nights.ts';

test('every maze is a rectangle, closed all the way round', () => {
  for (const map of MAPS) {
    const maze = new Maze(map);
    assert.deepEqual([maze.width, maze.height], [21, 13]);
    assert.ok(map.trim().split('\n').every((row) => row.length === maze.width));
    for (let x = 0; x < maze.width; x++) {
      assert.ok(!maze.isOpen(x, 0) && !maze.isOpen(x, maze.height - 1));
    }
    for (let y = 0; y < maze.height; y++) {
      assert.ok(!maze.isOpen(0, y) && !maze.isOpen(maze.width - 1, y));
    }
  }
});

test('turned, a maze has the same ways through it', () => {
  for (const map of MAPS) {
    const maze = new Maze(map);
    const { turned } = maze;
    assert.deepEqual([turned.width, turned.height], [maze.height, maze.width]);
    for (const { x, y } of maze.grubs) {
      for (const way of Object.keys(DIRECTIONS) as Direction[]) {
        assert.equal(turned.canGo({ x: y, y: x }, TURNED[way]), maze.canGo({ x, y }, way));
      }
    }
  }
});

test('in every maze the kiwi can reach every grub and predator, and nowhere is a dead end', () => {
  for (const map of MAPS) {
    const maze = new Maze(map);
    const seen = new Set([`${maze.kiwi.x},${maze.kiwi.y}`]);
    const waiting = [maze.kiwi];
    for (let tile = waiting.pop(); tile !== undefined; tile = waiting.pop()) {
      const exits = maze.exits(tile);
      assert.ok(exits.length >= 2, `${tile.x},${tile.y} is a dead end`);
      for (const exit of exits) {
        const next = { x: tile.x + DIRECTIONS[exit].x, y: tile.y + DIRECTIONS[exit].y };
        if (!seen.has(`${next.x},${next.y}`)) {
          seen.add(`${next.x},${next.y}`);
          waiting.push(next);
        }
      }
    }
    assert.ok([...maze.grubs, ...maze.starts].every(({ x, y }) => seen.has(`${x},${y}`)));
  }
});

test('every maze is different, with a kiwi, traps, and a place for each predator well away from the kiwi', () => {
  assert.equal(new Set(MAPS).size, 10);
  for (const map of MAPS) {
    const { kiwi, starts, traps } = new Maze(map);
    assert.equal(starts.length, 4);
    assert.ok(traps.length >= 2);
    assert.ok(starts.every(({ x, y }) => Math.abs(x - kiwi.x) + Math.abs(y - kiwi.y) >= 8));
  }
});

test('two predators come on the first night, then up to four, then a second of each from the eleventh, and they get harder', () => {
  assert.deepEqual([1, 2, 3, 4, 10, 11, 12, 13, 14, 50].map((number) => night(number).predators.length), [2, 3, 4, 4, 4, 5, 6, 7, 8, 8]);
  assert.deepEqual(night(14).predators.slice(4), night(14).predators.slice(0, 4));
  assert.equal(night(3).faster, 0);
  assert.ok(night(4).faster > 0 && night(5).awaySeconds < night(4).awaySeconds);
  assert.deepEqual({ ...night(23) }, { ...night(33) });
  assert.equal(night(15).map, night(5).map);
});

test('there are two burrows from the fifth night, each beside one path, and well away from where predators start', () => {
  assert.deepEqual([1, 4, 5, 11].map((number) => new Maze(night(number).map).burrows.length), [0, 0, 2, 2]);
  for (const map of MAPS) {
    const maze = new Maze(map);
    assert.equal(maze.burrows.length, 2);
    for (const { x, y } of maze.burrows) {
      assert.equal(maze.exits({ x, y }).length, 1);
      assert.ok(maze.starts.every((start) => Math.abs(start.x - x) + Math.abs(start.y - y) >= 5));
    }
  }
});
