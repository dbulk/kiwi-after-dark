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
  wait(2.9);
  assert.deepEqual([kiwi.x, stoat.x, stoat.y], before, 'not before the count is over');
  wait(0.2);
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
  assert.equal(element.state, 'counting');
  wait(3.1);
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

test('bait can not be eaten while it is paused or counting', () => {
  const element = play();
  const { game } = element;
  let eaten = 0;
  game.eat = () => { eaten++; return []; };
  const page = element.shadowRoot?.querySelector('.page');
  const tap = (): void => {
    for (const type of ['pointerdown', 'pointerup']) {
      page?.dispatchEvent(Object.assign(new MouseEvent(type), { pointerType: 'touch' }));
    }
  };
  tap();
  press('e', 'KeyE');
  assert.equal(eaten, 2);
  press('p', 'KeyP');
  tap();
  press('e', 'KeyE');
  wait(1);
  look(element).click('Resume');
  assert.equal(element.state, 'counting');
  tap();
  press('e', 'KeyE');
  assert.equal(eaten, 2);
  element.remove();
});

test('scores and settings from earlier versions are still there', () => {
  for (const [key, saved] of [['mine', '[{"score":8250,"at":1766400000000}]']]) {
    localStorage.clear();
    localStorage.setItem(`kiwi-after-dark:${key}`, saved);
    localStorage.setItem('kiwi-after-dark:muted', 'true');
    const element = document.createElement('kiwi-after-dark');
    document.body.replaceChildren(element);
    look(element).click('High Scores');
    assert.match(look(element).text, /8,250/, key);
    look(element).click('Sound: Off'); // throws if it isn't
  }
  localStorage.clear();
});
