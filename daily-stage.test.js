'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { STAGE, stageBounds, createStageControl } = require('./daily-stage');
const { SCENES } = require('./daily-layout');
test('stage is pinned to the top center of the work area', () => {
  const a = { x: 1920, y: 32, width: 1600, height: 900 };
  const b = stageBounds(a);
  assert.deepEqual(b, { x: 1920 + 440, y: 32, width: 720, height: 272 });
});
test('stage fits every island scene size', () => {
  for (const [w, h] of Object.values(SCENES)) { assert.ok(w <= STAGE.width && h <= STAGE.height); }
});
test('small work areas clamp the stage', () => {
  assert.deepEqual(stageBounds({ x: -600, y: 20, width: 450, height: 230 }), { x: -594, y: 20, width: 438, height: 222 });
  const tiny = stageBounds({ x: 0, y: 0, width: 5, height: 5 });
  assert.ok(tiny.width >= 1 && tiny.height >= 1);
});
test('stage control validates input and only acts while the daily routine is active', () => {
  let active = true; const calls = [];
  const c = createStageControl({ isActive: () => active, setIgnoreMouse: v => calls.push(v), validScene: require('./daily-layout').validScene });
  assert.equal(c.markScene('weather', false), true); assert.equal(c.scene, 'weather');
  for (const bad of [['panel', false], ['weather', 'x'], [null, true], ['__proto__', true]]) assert.throws(() => c.markScene(...bad));
  assert.equal(c.scene, 'weather');
  assert.equal(c.setHit(false), true); assert.equal(c.setHit(true), true); assert.deepEqual(calls, [true, false]);
  for (const bad of ['true', 1, null, undefined, {}]) assert.throws(() => c.setHit(bad));
  active = false;
  assert.equal(c.markScene('news', false), false); assert.equal(c.setHit(false), false); assert.equal(c.scene, 'weather'); assert.equal(calls.length, 2);
  c.reset(); assert.equal(c.scene, '');
});
test('stage control survives a failing native call', () => {
  const c = createStageControl({ isActive: () => true, setIgnoreMouse: () => { throw Error('destroyed'); }, validScene: () => true });
  assert.equal(c.setHit(true), false);
});
