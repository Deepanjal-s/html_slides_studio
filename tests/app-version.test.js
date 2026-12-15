import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAppVersion} from '../build/appVersion.js';
test('build version uses India date/time across a UTC date boundary',()=>{
  assert.match(createAppVersion(new Date('2026-12-14T20:00:00Z')),/^2026\.12\.15-013000-[a-f0-9]{6}$/);
});
