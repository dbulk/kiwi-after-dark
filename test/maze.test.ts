import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DIRECTIONS, FIRST_NIGHT, Maze } from '../src/maze.ts';

const maze = new Maze(FIRST_NIGHT);

test('the maze is a rectangle, closed all the way round', () => {
  assert.deepEqual([maze.width, maze.height], [21, 13]);
  assert.ok(FIRST_NIGHT.trim().split('\n').every((row) => row.length === maze.width));
  for (let x = 0; x < maze.width; x++) {
    assert.ok(!maze.isOpen(x, 0) && !maze.isOpen(x, maze.height - 1));
  }
  for (let y = 0; y < maze.height; y++) {
    assert.ok(!maze.isOpen(0, y) && !maze.isOpen(maze.width - 1, y));
  }
});

test('the kiwi can reach every grub and predator, and nowhere is a dead end', () => {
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
});
