import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { isRunning, look, press, wait } from './browser.ts';
import type { Game } from '../src/game.ts';

// Vite turns an imported picture into its address, and node can't
registerHooks({
  load: (url, context, next) => url.endsWith('.png')
    ? { format: 'module', source: 'export default "";', shortCircuit: true }
    : next(url, context)
});
await import('../src/main.ts'); // once there's a browser for it

type Kiwi = HTMLElement & { game: Game, state: string };

function play (): Kiwi {
  const element = document.createElement('kiwi-after-dark') as Kiwi;
  document.body.replaceChildren(element);
  wait(1);
  look(element).click('Play');
  return element;
}

test('the arrows move the kiwi, and everything stops while it is paused', () => {
  const element = play();
  const { kiwi, predators: [{ walker: stoat }] } = element.game;
  assert.ok(stoat !== undefined);
  press('ArrowLeft');
  wait(0.5);
  assert.ok(kiwi.x < 10);
  press('p', 'KeyP');
  assert.equal(element.state, 'paused');
  assert.equal(isRunning(), false);
  const before = [kiwi.x, stoat.x, stoat.y];
  wait(1);
  assert.deepEqual([kiwi.x, stoat.x, stoat.y], before);
  press('Escape');
  wait(0.1);
  assert.notEqual(kiwi.x, before[0]);
});

test('the last grub leads to the next night, and being caught for the last time ends the game', () => {
  const element = play();
  const { game } = element;
  const left = (game as unknown as { left: Map<number, unknown> }).left;
  for (const key of [...left.keys()].filter((key) => key !== 9 * 21 + 9)) {
    left.delete(key);
  }
  press('ArrowLeft');
  wait(1);
  assert.equal(element.state, 'paused');
  assert.equal(look(element).title, 'Night 2');
  assert.match(look(element).text, /Watch out for the cat/);
  look(element).click('Go');
  assert.equal(element.state, 'playing');
  assert.notEqual(element.game, game);
  assert.equal(element.game.score, game.score);

  element.game.lives = 1;
  element.game.predators[0].walker = element.game.kiwi;
  wait(1);
  assert.equal(element.state, 'over');
  assert.match(look(element).text, /You made it to night 2/);
  look(element).click('Play Again');
  assert.equal(element.game.score, 0);
  assert.equal(element.game.predators.length, 2);
});
