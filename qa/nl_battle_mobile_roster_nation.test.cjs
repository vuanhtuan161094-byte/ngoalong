'use strict';

const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const builder = fs.readFileSync(path.join(__dirname, '..', 'tools/build_ngoa_long_mode.py'), 'utf8');
const start = builder.indexOf('function nlBattleMobileNationLabel(');
const end = builder.indexOf("if(window.__P2_ENABLE_QA__&&window.__P2_QA__)", start);
assert.ok(start >= 0 && end > start, 'canonical P2 roster adapter must be embedded in the mode builder');
const adapter = builder.slice(start, end);

function installRosterAdapter(initialHeading, battleMode, nation) {
  let baseCalls = 0;
  const heading = { textContent: initialHeading };
  const document = { querySelector: selector => selector === '#battle-mobile-roster .mobile-roster-side h3' ? heading : null };
  const render = new Function('renderBattleMobileRoster', 'battle', 'document', 'NATIONS', 'game',
    `${adapter}; return renderBattleMobileRoster;`)(
      () => { baseCalls += 1; },
      battleMode ? { mode: battleMode } : null,
      document,
      nation ? { [nation.id]: { name: nation.name } } : {},
      { nation: nation?.id || 'missing' }
    );
  render();
  return { heading: heading.textContent, baseCalls };
}

test('P2 compact roster names the selected nation and preserves the live unit count', () => {
  assert.deepEqual(installRosterAdapter('Thục quân · 4/5', 'campaign', { id: 'ngo', name: 'Ngô' }), {
    heading: 'Ngô quân · 4/5', baseCalls: 1
  });
  assert.deepEqual(installRosterAdapter('Thục quân · 5/5', 'tower', { id: 'nguy', name: 'Ngụy' }), {
    heading: 'Ngụy quân · 5/5', baseCalls: 1
  });
});

test('adapter keeps P2 mode behavior and handles an unavailable nation safely', () => {
  assert.deepEqual(installRosterAdapter('Thục quân · 5/5', 'campaign', null), {
    heading: 'Quân ta · 5/5', baseCalls: 1
  });
  assert.deepEqual(installRosterAdapter('Thục quân · 5/5', 'cltq', { id: 'ngo', name: 'Ngô' }), {
    heading: 'Thục quân · 5/5', baseCalls: 1
  });
});
