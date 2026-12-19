import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_THEME,
  THEME_IDS,
  THEME_LIST,
  getThemeInitScript,
  getThemeMeta,
  isValidTheme,
  resolveTheme,
} from '../src/lib/theme.js';

test('only liquid-glass and netflix themes are enabled', () => {
  assert.deepEqual(THEME_IDS, ['liquid-glass', 'netflix']);
  assert.equal(THEME_LIST.length, 2);
  assert.equal(DEFAULT_THEME, 'liquid-glass');
  assert.equal(isValidTheme('liquid-glass'), true);
  assert.equal(isValidTheme('netflix'), true);
  assert.equal(isValidTheme('retro-80s'), false);
  assert.equal(isValidTheme('wap-9x'), false);
});

test('removed themes normalize safely to DEFAULT_THEME', () => {
  assert.equal(resolveTheme('retro-80s'), DEFAULT_THEME);
  assert.equal(resolveTheme('wap-9x'), DEFAULT_THEME);
  assert.equal(resolveTheme('retro-80s', 'wap-9x'), DEFAULT_THEME);
  assert.equal(resolveTheme('wap-9x', 'netflix'), 'netflix');
  assert.equal(getThemeMeta('retro-80s').id, DEFAULT_THEME);
  assert.equal(getThemeMeta('wap-9x').id, DEFAULT_THEME);
});

test('theme init script normalizes removed defaultTheme and restricts valid IDs', () => {
  const script = getThemeInitScript('wap-9x');
  assert.match(script, /\["liquid-glass","netflix"\]/);
  assert.match(script, /var d="liquid-glass"/);
  assert.doesNotMatch(script, /retro-80s|wap-9x/);
});
