// Run: node --test forevertas/conditions/validate.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validate } from './validate.js';

const ok = [
  'kmh(car.speed) > 300',
  'inside(box1) and kmh(car.speed) > 300',
  'inside("Uber box")',
  'distance(car.position, shape1) < 2',
  'distance(car.position, (0, 0, 0)) < 10',
  'distance(car.pos, (-512.5, 9, 300)) <= 4',
  'car.completed_laps >= 1',
  'car.laps >= 1 # first finish',
  'abs(car.vel.x) < 5 // inline comment',
  'sqrt(car.vel.x * car.vel.x + car.vel.z * car.vel.z) > 80',
  'round(kmh(car.speed)) == 400',
  'min(car.y, 100) > 20 OR car.cps >= 2 && race.time < 12',
  '(car.gear >= 5 or car.sliding = 0) and car.y > 9',
  'car.wheels.frontleft.groundcontact = 1',
  'CAR.SPEED > 50',
  'car.x - car.prev.x > 0.5',
  'abs(deg(car.pitch)) < 10',
  '-car.vel.z > 10',
];
const bad = [
  ['inside(box1) = 1', /needs a number/],
  ['car.speed', /must be a condition/],
  ['kmh(car.speed) > 300 and', /ends too early/],
  ['iterations > 10', /outside the simple set/],
  ['time_since(last_improvement.time) > 5', /outside the simple set/],
  ['camera.x > 1', /telemetry/],
  ['car.position > 3', /needs a number, not a vector/],
  ['car.speedd > 3', /unknown name/],
  ['1 < car.y < 5', /chained/],
  ['inside(car.position)', /name of a box/],
  ['distance((1,2), box1) < 3', /three numbers/],
  ['kmh(car.speed, 1) > 3', /takes 1 argument/],
  ['car.speed > 3 ; x', /not part of/],
  ['distance(car.speed, box1) < 2', /needs a vector/],
];

for (const line of ok) test(`accepts: ${line}`, () => {
  const r = validate([line]);
  assert.equal(r.ok, true, JSON.stringify(r.lines[0].error));
});
for (const [line, re] of bad) test(`rejects: ${line}`, () => {
  const r = validate([line]);
  assert.equal(r.ok, false);
  assert.match(r.lines[0].error.message, re);
});
test('comment-only lines are skipped, but an all-comment script is empty', () => {
  assert.equal(validate(['# hi', 'car.y > 1']).ok, true);
  assert.equal(validate(['# hi']).empty, true);
});
test('more than four lines is too many', () => {
  assert.equal(validate(Array(5).fill('car.y > 1')).tooMany, true);
});
test('reports triggers it saw', () => {
  assert.deepEqual(validate(['inside(box1) or distance(car.pos, "L shape") < 1']).lines[0].triggers, ['box1', 'L shape']);
});
