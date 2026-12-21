import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  LEADERBOARD_TITLE_BY_SLOT,
  NAME_COLORS,
  PROFILE_CARD_THEMES,
  TITLES,
  buildUnlockedCardThemeIds,
  buildUnlockedNameColorIds,
  buildUnlockedTitleIds,
  computeLevelInfo,
  computeRankUpHint,
  formatWatchDuration,
  getLeaderboardTitleId,
  getNameColorById,
  getProfileCardThemeById,
  getVietnamDateKey,
  getVietnamHour,
  getVietnamMonthKey,
  getVietnamWeekKey,
  isUserWeeklyKing,
  resolveUserLeaderboardTitles,
  resolveWeeklyKingEmails,
  sanitizeLeaderboardEquippedTitle,
} from '../src/lib/gamification.js';

// 1. Level progression
const lv1 = computeLevelInfo(0);
assert.equal(lv1.level, 1);
assert.equal(lv1.rankName, 'Khán Giả Mới');
assert.equal(lv1.xpNeededForNext, 60);

const lv2 = computeLevelInfo(60);
assert.equal(lv2.level, 2);
assert.equal(lv2.progressPct, 0);

const lv6 = computeLevelInfo(60 * 25);
assert.equal(lv6.level, 6);
assert.equal(lv6.rankName, 'Tín Đồ Điện Ảnh');

// 2. Achievements integrity
assert.equal(ACHIEVEMENTS.length, 15);
for (const ach of ACHIEVEMENTS) {
  assert.ok(TITLES[ach.titleId], `Missing title for achievement ${ach.id}`);
}

// 3. Special titles: Admin Sovereign & Weekly King
assert.ok(TITLES.admin_sovereign, 'Admin exclusive title must exist');
assert.ok(TITLES.weekly_king, 'Weekly King title must exist');

const normalTitles = buildUnlockedTitleIds(['first_watch'], { isAdmin: false, isWeeklyKing: false });
assert.deepEqual(normalTitles, ['title_newbie']);

const adminTitles = buildUnlockedTitleIds(['first_watch'], { isAdmin: true, isWeeklyKing: true });
assert.ok(adminTitles.includes('admin_sovereign'));
assert.ok(adminTitles.includes('weekly_king'));
assert.ok(adminTitles.includes('title_newbie'));

// 4. Vietnam timezone helpers (UTC 17:30 -> VN 00:30 next day)
const utcEvening = new Date('2026-05-10T17:30:00.000Z');
assert.equal(getVietnamDateKey(utcEvening), '2026-05-11');
assert.equal(getVietnamHour(utcEvening), 0);
assert.equal(getVietnamMonthKey(utcEvening), 'month:2026-05');
assert.match(getVietnamWeekKey(utcEvening), /^week:2026-W\d{2}$/);

// 5. Duration formatting
assert.equal(formatWatchDuration(45), '45 giây');
assert.equal(formatWatchDuration(1800), '30 phút');
assert.equal(formatWatchDuration(3600), '1 giờ');
assert.equal(formatWatchDuration(5400), '1g 30p');

// 6. Name colors: fallback, Lv.1 solid unlock, progressive unlock, admin full unlock
assert.equal(getNameColorById(null), null);
assert.equal(getNameColorById('non_existent_color'), null);
assert.equal(getNameColorById('fx_rainbow')?.effectClass, 'uyn-name-rainbow');

const lv1Colors = buildUnlockedNameColorIds([], { level: 1, isAdmin: false });
const solidIds = Object.values(NAME_COLORS).filter((c) => c.group === 'solid').map((c) => c.id);
assert.equal(solidIds.length, 6);
for (const id of solidIds) {
  assert.ok(lv1Colors.includes(id), `Lv.1 user should unlock solid color ${id}`);
}
assert.ok(!lv1Colors.includes('grad_sunset'), 'Lv.1 user should not unlock Lv.2 gradient');
assert.ok(!lv1Colors.includes('fx_rainbow'), 'Lv.1 user should not unlock Lv.10 rainbow');

const progressedColors = buildUnlockedNameColorIds(['first_watch', 'streak_7', 'complete_10'], {
  level: 6,
  isAdmin: false,
});
assert.ok(progressedColors.includes('grad_candy'));
assert.ok(progressedColors.includes('grad_cyberpunk'));
assert.ok(progressedColors.includes('fx_neon_fire'));
assert.ok(progressedColors.includes('fx_gold_shimmer'));
assert.ok(!progressedColors.includes('fx_rainbow'));

const adminColors = buildUnlockedNameColorIds([], { level: 1, isAdmin: true });
assert.equal(adminColors.length, Object.keys(NAME_COLORS).length);

// 7. Dual Weekly Top #1 logic (Watch Time #1 + XP #1) & stale weekly_king sanitization
const dualKings = resolveWeeklyKingEmails({
  watchTopEmail: 'Alice@Example.com ',
  xpTopEmail: 'bob@example.com',
});
assert.deepEqual(dualKings, ['alice@example.com', 'bob@example.com']);
assert.equal(isUserWeeklyKing('alice@example.com', dualKings), true);
assert.equal(isUserWeeklyKing('BOB@EXAMPLE.COM', dualKings), true);
assert.equal(isUserWeeklyKing('charlie@example.com', dualKings), false);

// Same user holds both Top #1 spots -> deduplicated to 1 entry
const sameKing = resolveWeeklyKingEmails({
  watchTopEmail: 'alice@example.com',
  xpTopEmail: 'ALICE@example.com',
});
assert.deepEqual(sameKing, ['alice@example.com']);
assert.equal(isUserWeeklyKing('alice@example.com', sameKing), true);

// Empty week -> no kings
assert.deepEqual(resolveWeeklyKingEmails({ watchTopEmail: null, xpTopEmail: null }), []);

// Stale equippedTitleId === 'weekly_king' stripped when user is no longer Weekly King
assert.equal(sanitizeLeaderboardEquippedTitle('weekly_king', { isWeeklyKing: false, isAdmin: false }), null);
assert.equal(
  sanitizeLeaderboardEquippedTitle('weekly_king', { isWeeklyKing: false, isAdmin: true }),
  'admin_sovereign'
);
assert.equal(
  sanitizeLeaderboardEquippedTitle('weekly_king', { isWeeklyKing: true, isAdmin: false }),
  'weekly_king'
);
assert.equal(
  sanitizeLeaderboardEquippedTitle('limited_vo_iu_tung', { isWeeklyKing: false, isAdmin: false }),
  'limited_vo_iu_tung'
);

// 7b. 6-slot Leaderboard Crown Titles (3 periods x 2 metrics)
assert.equal(Object.keys(LEADERBOARD_TITLE_BY_SLOT).length, 6);
assert.equal(getLeaderboardTitleId('week', 'watchSeconds'), 'weekly_king');
assert.equal(getLeaderboardTitleId('week', 'xp'), 'weekly_xp_king');
assert.equal(getLeaderboardTitleId('month', 'watchSeconds'), 'monthly_watch_king');
assert.equal(getLeaderboardTitleId('month', 'xp'), 'monthly_xp_king');
assert.equal(getLeaderboardTitleId('all', 'watchSeconds'), 'alltime_watch_king');
assert.equal(getLeaderboardTitleId('all', 'xp'), 'alltime_xp_king');

const sampleHolders = {
  'week:watchSeconds': 'alice@example.com',
  'week:xp': 'bob@example.com',
  'month:watchSeconds': 'alice@example.com',
  'month:xp': 'carol@example.com',
  'all:watchSeconds': 'dave@example.com',
  'all:xp': 'alice@example.com',
};
assert.deepEqual(resolveUserLeaderboardTitles('ALICE@example.com', sampleHolders), [
  'weekly_king',
  'monthly_watch_king',
  'alltime_xp_king',
]);
assert.deepEqual(resolveUserLeaderboardTitles('bob@example.com', sampleHolders), ['weekly_xp_king']);
assert.deepEqual(resolveUserLeaderboardTitles('nobody@example.com', sampleHolders), []);

const unlockedForAlice = buildUnlockedTitleIds([], {
  leaderboardTitleIds: resolveUserLeaderboardTitles('alice@example.com', sampleHolders),
});
assert.deepEqual(unlockedForAlice, ['weekly_king', 'monthly_watch_king', 'alltime_xp_king']);

assert.equal(
  sanitizeLeaderboardEquippedTitle('monthly_watch_king', { leaderboardTitleIds: ['weekly_king'] }),
  null
);
assert.equal(
  sanitizeLeaderboardEquippedTitle('monthly_watch_king', { leaderboardTitleIds: ['monthly_watch_king'] }),
  'monthly_watch_king'
);

// 8. Client-side rank-up hint (including <60s -> 1 phút edge case)
const sampleEntries = [
  { rank: 1, watchSeconds: 10000, xp: 1000 },
  { rank: 2, watchSeconds: 7200, xp: 800 },
  { rank: 3, watchSeconds: 7170, xp: 750 },
  { rank: 4, watchSeconds: 2610, xp: 400 },
];
assert.equal(
  computeRankUpHint({ myStanding: sampleEntries[0], entries: sampleEntries, metric: 'watchSeconds' })?.text,
  'Đang dẫn đầu bảng xếp hạng!'
);
// Gap = 30s (<60s) -> minimum 1 phút
assert.equal(
  computeRankUpHint({ myStanding: sampleEntries[2], entries: sampleEntries, metric: 'watchSeconds' })?.text,
  'Xem thêm 1 phút nữa để vượt #2'
);
// Gap = 4560s (1h 16m)
assert.equal(
  computeRankUpHint({ myStanding: sampleEntries[3], entries: sampleEntries, metric: 'watchSeconds' })?.text,
  'Xem thêm 1g 16p nữa để vượt #3'
);
// XP tab
assert.equal(
  computeRankUpHint({ myStanding: sampleEntries[3], entries: sampleEntries, metric: 'xp' })?.text,
  'Cần thêm 350 XP để vượt #3'
);
// Hidden or outside fetched list -> null
assert.equal(
  computeRankUpHint({ myStanding: { ...sampleEntries[3], hidden: true }, entries: sampleEntries, metric: 'xp' }),
  null
);
assert.equal(
  computeRankUpHint({ myStanding: { rank: 60, watchSeconds: 100, xp: 10 }, entries: sampleEntries, metric: 'xp' }),
  null
);

// 9. Profile card themes unlock progression & fallback
assert.equal(getProfileCardThemeById(null).id, 'card_midnight');
assert.equal(getProfileCardThemeById('non_existent').id, 'card_midnight');
assert.equal(getProfileCardThemeById('card_cyber_neon').id, 'card_cyber_neon');

const lv1Cards = buildUnlockedCardThemeIds([], { level: 1, isAdmin: false });
assert.deepEqual(lv1Cards, ['card_midnight']);

const progressedCards = buildUnlockedCardThemeIds(['first_watch', 'streak_3', 'marathon_3h'], {
  level: 4,
  isAdmin: false,
});
assert.ok(progressedCards.includes('card_midnight'));
assert.ok(progressedCards.includes('card_cyber_neon'));
assert.ok(progressedCards.includes('card_sakura_mist'));
assert.ok(progressedCards.includes('card_sunset_cinema'));
assert.ok(progressedCards.includes('card_emerald_aurora'));
assert.ok(progressedCards.includes('card_crimson_ember'));
assert.ok(!progressedCards.includes('card_cosmic_gold'));
assert.ok(!progressedCards.includes('card_admin_sovereign'));

const adminCards = buildUnlockedCardThemeIds([], { level: 1, isAdmin: true });
assert.equal(adminCards.length, Object.keys(PROFILE_CARD_THEMES).length);

console.log('gamification.test.mjs passed!');
