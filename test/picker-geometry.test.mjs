import test from 'node:test';
import assert from 'node:assert/strict';
import { PREVIOUS_PICKER_HEIGHT, PICKER_TARGET_HEIGHT, pickerHeightFor, pickerAnchorFrame } from '../src/client/picker-geometry.js';

test('twice the original popup height at the usual desktop position', () => {
  assert.equal(PREVIOUS_PICKER_HEIGHT, 190);
  assert.equal(PICKER_TARGET_HEIGHT, 380);
  assert.equal(pickerHeightFor(980, 1233), 380);
});

test('never exceeds available space above the popup or the viewport', () => {
  assert.equal(pickerHeightFor(260, 1233), 248);
  assert.equal(pickerHeightFor(180, 1233), 168);
  assert.equal(pickerHeightFor(980, 250), 238);
  assert.equal(pickerHeightFor(0, 900), 0);
  assert.equal(pickerHeightFor(-20, 900), 0);
  assert.equal(pickerHeightFor(NaN, 900), 380);
});

test('portal frame stays aligned to the composer card with the same six-pixel gap', () => {
  assert.deepEqual(pickerAnchorFrame({ left: 240, top: 520, width: 860 }, 900), { left: 240, width: 860, bottom: 386 });
  assert.deepEqual(pickerAnchorFrame({ left: -4, top: 10, width: 0 }, 700), { left: 0, width: 0, bottom: 696 });
});
