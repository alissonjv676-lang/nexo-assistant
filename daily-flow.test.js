'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Cancelled, skyTheme, greeting, nowIndex, rainPeak, createClock } = require('./daily-flow');

// Relógio falso controlável.
function fake() {
  let t = 0, id = 0; const timers = new Map();
  return {
    setT: (fn, ms) => { const k = ++id; timers.set(k, { at: t + ms, fn }); return k; },
    clearT: k => timers.delete(k),
    now: () => t,
    advance(ms) {
      const end = t + ms;
      for (;;) {
        const next = [...timers.entries()].filter(([, v]) => v.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        t = next[1].at; timers.delete(next[0]); next[1].fn();
      }
      t = end;
    },
    count: () => timers.size
  };
}
const flush = () => new Promise(r => setImmediate(r));

test('sky theme follows WMO code and day/night', () => {
  assert.equal(skyTheme(0, true), 'sun');
  assert.equal(skyTheme(0, false), 'night');
  assert.equal(skyTheme(2, true), 'cloud');
  assert.equal(skyTheme(63, true), 'rain');
  assert.equal(skyTheme(80, false), 'rain');
  assert.equal(skyTheme(95, true), 'storm');
  assert.equal(skyTheme(73, true), 'snow');
  assert.equal(skyTheme(0, null), 'sun');
  assert.equal(skyTheme(77777, true), 'neutral');
  assert.equal(skyTheme(null, undefined), 'neutral');
});

test('greeting by hour', () => {
  const at = h => greeting(new Date(2026, 0, 1, h));
  assert.deepEqual([at(3), at(9), at(14), at(21)], ['Boa madrugada', 'Bom dia', 'Boa tarde', 'Boa noite']);
});

test('nowIndex only for live data; rainPeak ignores missing values', () => {
  const hours = [{ time: '09:00' }, { time: '10:00' }, { time: '11:00' }];
  assert.equal(nowIndex({ time: '2026-11-30T10:15', hours }), 1);
  assert.equal(nowIndex({ time: '2026-11-30T10:15', hours, stale: true }), -1);
  assert.equal(nowIndex({ time: '2026-11-30T10:15', hours, forecastOnly: true }), -1);
  assert.equal(nowIndex(null), -1);
  assert.equal(rainPeak([{ rain: null }, { rain: 0 }]), -1);
  assert.equal(rainPeak([{ rain: 10 }, { rain: 70 }, { rain: 40 }]), 1);
  assert.equal(rainPeak(undefined), -1);
});

test('clock sleeps, pauses with remaining time and resumes', async () => {
  const f = fake(), c = createClock(f); let done = false;
  c.sleep(1000).then(() => { done = true; });
  f.advance(400); c.pause(); f.advance(5000); await flush();
  assert.equal(done, false, 'paused clock must not fire');
  c.resume(); f.advance(599); await flush(); assert.equal(done, false);
  f.advance(1); await flush(); assert.equal(done, true);
});

test('until resolves with the promise value or times out, and survives rejection', async () => {
  const f = fake(), c = createClock(f);
  assert.equal(await c.until(Promise.resolve('dados'), 5000), 'dados');
  assert.equal(f.count(), 0, 'timer released when promise wins');
  assert.equal(await c.until(Promise.reject(Error('x')), 5000), undefined);
  let r; c.until(new Promise(() => {}), 300).then(v => { r = v; });
  f.advance(300); await flush(); assert.equal(r, 'timeout');
});

test('cancel rejects pending and future sleeps', async () => {
  const f = fake(), c = createClock(f);
  const p = c.sleep(1000), q = c.until(new Promise(() => {}), 1000);
  c.cancel();
  await assert.rejects(p, Cancelled); await assert.rejects(q, Cancelled);
  await assert.rejects(c.sleep(1), Cancelled); await assert.rejects(c.until(1, 1), Cancelled);
  assert.equal(f.count(), 0);
});

test('sleep started while paused waits for resume', async () => {
  const f = fake(), c = createClock(f); let done = false;
  c.pause(); c.sleep(100).then(() => { done = true; });
  f.advance(1000); await flush(); assert.equal(done, false);
  c.resume(); f.advance(100); await flush(); assert.equal(done, true);
});

test('a network result received while paused does not advance the routine', async () => {
  const f=fake(), c=createClock(f); let resolve, done=false;
  const p=c.until(new Promise(r=>{resolve=r;}),1000).then(v=>{done=v;});
  f.advance(200); c.pause(); resolve('weather'); await flush(); f.advance(10000); await flush();
  assert.equal(done,false); c.resume(); await p; assert.equal(done,'weather'); assert.equal(f.count(),0);
});
test('speed preference scales visual time but not network deadlines', async () => {
  const f=fake(), c=createClock({...f,speed:1.35}); let done=false;
  c.sleep(1000).then(()=>{done=true;}); f.advance(1349); await flush();assert.equal(done,false);
  f.advance(1);await flush();assert.equal(done,true);
  const p=c.until(new Promise(()=>{}),1000); f.advance(1000);assert.equal(await p,'timeout');
});
