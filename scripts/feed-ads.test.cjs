const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const Module = require('node:module');

process.env.EXPO_PUBLIC_ADFIT_FEED_UNIT_300 = 'DAN-app300';
delete process.env.EXPO_PUBLIC_ADFIT_FEED_UNIT_250;

function load(callShell) {
  const filename = path.resolve(__dirname, '../src/screens/portfolio/feedAds.ts');
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = new Module(filename);
  module.require = () => ({ callShell });
  module._compile(code, filename);
  return module.exports;
}

test('only a shell that supports feed ads gets an ad unit', () => {
  const { feedAdUnit } = load();
  global.window = {};
  assert.equal(feedAdUnit(300), undefined, 'browser or older shell');
  global.window = { __SYAK_ADFIT_FEED__: true };
  assert.equal(feedAdUnit(300), 'DAN-app300');
  assert.equal(feedAdUnit(250), undefined, 'unit not issued');
});

test('the shell is prepared once and a falsy or failed result means no ads', async () => {
  let calls = 0;
  const once = load(async () => { calls++; return true; });
  assert.deepEqual(await Promise.all([once.prepareFeedAds(), once.prepareFeedAds()]), [true, true]);
  assert.equal(calls, 1);
  assert.equal(await load(async () => 1).prepareFeedAds(), true);
  assert.equal(await load(async () => 0).prepareFeedAds(), false);
  assert.equal(await load(async () => null).prepareFeedAds(), false);
  assert.equal(await load(async () => { throw new Error('timeout'); }).prepareFeedAds(), false);
});

test('a no-fill reports failure and leaving the screen cancels it', () => {
  global.window = {};
  global.document = { createElement: () => ({ style: {}, dataset: {}, querySelector: () => null }) };
  const { loadFeedAd } = load();
  const host = { nodes: [], append(...n) { this.nodes = n; }, replaceChildren() { this.nodes = []; } };
  let failures = 0;
  const options = { unit: 'DAN-app300', width: 300, height: 250, slot: 2 };
  const stop = loadFeedAd(host, options, () => failures++);
  assert.equal(host.nodes[0].dataset.adUnit, 'DAN-app300');
  const callback = window[host.nodes[0].dataset.adOnfail];
  callback();
  assert.equal(failures, 1);
  stop();
  callback();
  assert.equal(failures, 1);
  assert.equal(host.nodes.length, 0);
  assert.deepEqual(Object.keys(window), []);
});
