import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOG_COMMENT_PAGE_SIZE,
  BLOG_LIMITS,
  BLOG_PRESETS,
  formatBlogDateTime,
  isLightHexColor,
  normalizeBlogTheme,
  parseMusicSource,
  sanitizeBlogComment,
  sanitizeHexColor,
  sanitizeSafeUrl,
  slugifyBlogUsername,
  tokenizeInlineFormatting,
} from '../src/lib/blog.js';

test('sanitizeHexColor accepts 3/6 hex and rejects invalid values', () => {
  assert.equal(sanitizeHexColor('#abc', '#000000'), '#AABBCC');
  assert.equal(sanitizeHexColor('#3b6ea5', '#000000'), '#3B6EA5');
  assert.equal(sanitizeHexColor('red', '#112233'), '#112233');
  assert.equal(sanitizeHexColor('javascript:alert(1)', '#112233'), '#112233');
});

test('sanitizeSafeUrl allows only http/https', () => {
  assert.equal(sanitizeSafeUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg');
  assert.equal(sanitizeSafeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>'), '');
});

test('slugifyBlogUsername handles Vietnamese diacritics safely', () => {
  assert.equal(slugifyBlogUsername('Nguyễn Văn Đạt'), 'nguyen-van-dat');
  assert.equal(slugifyBlogUsername('  thtung_99  '), 'thtung_99');
});

test('normalizeBlogTheme enforces whitelisted presets, fonts, and borders', () => {
  const normalized = normalizeBlogTheme({
    preset: 'synthwave-sunset',
    borderStyle: 'dashed',
    fontFamily: 'georgia',
    pageBgColor: 'not-a-color',
    headerBannerUrl: 'javascript:evil()',
  });
  assert.equal(normalized.preset, 'synthwave-sunset');
  assert.equal(normalized.borderStyle, 'dashed');
  assert.equal(normalized.fontFamily, 'georgia');
  assert.equal(normalized.pageBgColor, BLOG_PRESETS['synthwave-sunset'].theme.pageBgColor);
  assert.equal(normalized.headerBannerUrl, '');

  assert.equal(isLightHexColor('#FFFFFF'), true);
  assert.equal(isLightHexColor('#1A0F33'), false);
});

test('parseMusicSource detects MP3, YouTube, Spotify safely', () => {
  const mp3 = parseMusicSource('https://cdn.example.com/song.mp3');
  assert.equal(mp3?.kind, 'audio');
  assert.equal(mp3?.audioUrl, 'https://cdn.example.com/song.mp3');

  const yt = parseMusicSource('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  assert.equal(yt?.kind, 'youtube');
  assert.equal(yt?.embedUrl, 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1');

  const sp = parseMusicSource('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');
  assert.equal(sp?.kind, 'spotify');
  assert.equal(sp?.embedUrl, 'https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT?utm_source=generator');

  assert.equal(parseMusicSource('javascript:alert(1)'), null);
});

test('tokenizeInlineFormatting parses bold, italic, links, and images safely', () => {
  const tokens = tokenizeInlineFormatting(
    'Hello **đậm** và *nghiêng* [link](https://example.com) ![ảnh](https://example.com/a.png)'
  );
  assert.deepEqual(
    tokens.map((t) => t.type),
    ['text', 'bold', 'text', 'italic', 'text', 'link', 'text', 'image']
  );

  // Reject javascript: links
  const bad = tokenizeInlineFormatting('[xss](javascript:alert(1))');
  assert.equal(bad.some((t) => t.type === 'link'), false);
});

test('formatBlogDateTime formats Vietnam timezone date string', () => {
  const formatted = formatBlogDateTime('2026-12-16T14:40:00.000Z');
  assert.equal(formatted, 'Thứ Tư, 16/12/2026 - 21:40');
});

test('sanitizeBlogComment preserves newlines, strips control chars, and enforces 500-char cap', () => {
  assert.equal(BLOG_COMMENT_PAGE_SIZE, 5);
  assert.equal(BLOG_LIMITS.commentContent, 500);
  assert.equal(sanitizeBlogComment('  Dòng 1\r\nDòng 2\u0000  '), 'Dòng 1\nDòng 2');
  assert.equal(sanitizeBlogComment('A\n\n\n\n\nB'), 'A\n\n\nB');
  assert.equal(sanitizeBlogComment('x'.repeat(600)).length, 500);
  assert.equal(sanitizeBlogComment('   '), '');
});
