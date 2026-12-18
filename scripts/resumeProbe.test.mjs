import test from 'node:test';
import assert from 'node:assert/strict';
import { createResumeProbe } from '../src/shell/resumeProbe.ts';

function setup(t) {
  t.mock.timers.enable({apis: ['setTimeout']});
  const sent = [];
  const view = {injectJavaScript: script => sent.push(script.match(/health-[0-9-]+/)[0])};
  const recover = t.mock.fn();
  let current = view;
  const probe = createResumeProbe(() => current, recover);
  const state = (...states) => states.forEach(probe.change);
  return {probe, sent, state, clear: () => {current = null;}, count: () => recover.mock.callCount()};
}

test('startup and transient inactive events never reset the feed', t => {
  const {state, sent, count, clear} = setup(t);
  state('inactive', 'active', 'inactive', 'active');
  clear();
  state('background', 'active');
  t.mock.timers.tick(12000);
  assert.equal(sent.length, 0);
  assert.equal(count(), 0);
});
test('delayed replies and navigation cancel recovery', t => {
  const {state, sent, count, probe} = setup(t);
  state('background', 'inactive', 'active');
  t.mock.timers.tick(5000);
  assert.equal(sent.length, 2);
  assert.equal(probe.acknowledge(sent[0]), true);
  state('background', 'active');
  assert.equal(probe.acknowledge(sent[0]), false);
  probe.cancel();
  t.mock.timers.tick(12000);
  assert.equal(count(), 0);
});
test('recover a genuinely unresponsive renderer once after retry', t => {
  const {state, count} = setup(t);
  state('background', 'active');
  t.mock.timers.tick(5000);
  assert.equal(count(), 0);
  t.mock.timers.tick(5000);
  assert.equal(count(), 1);
});
