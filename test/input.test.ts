import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Swipes, keyDirection } from '../src/input.ts';

test('arrows and WASD steer, and other keys are left alone', () => {
  assert.equal(keyDirection('ArrowUp'), 'up');
  assert.equal(keyDirection('KeyD'), 'right');
  assert.equal(keyDirection('Space'), undefined);
});

test('one touch can turn more than once, and small movements do nothing', () => {
  const swipes = new Swipes();
  assert.equal(swipes.move(50, 50), undefined); // not touching
  swipes.begin(0, 0);
  assert.equal(swipes.move(5, 5), undefined);
  assert.equal(swipes.move(30, 8), 'right');
  assert.equal(swipes.move(32, -20), 'up');
  assert.equal(swipes.end(), false);
  assert.equal(swipes.move(200, 0), undefined);
});

test('a touch that goes nowhere is a tap', () => {
  const swipes = new Swipes();
  assert.equal(swipes.end(), false); // there was no touch
  swipes.begin(0, 0);
  swipes.move(3, 3);
  assert.equal(swipes.end(), true);
});
