import assert from 'node:assert/strict';
import {
  ACHIEVEMENTS,
  TITLES,
  buildUnlockedTitleIds,
  computeLevelInfo,
  formatWatchDuration,
  getVietnamDateKey,
  getVietnamHour,
  getVietnamMonthKey,
  getVietnamWeekKey,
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

console.log('gamification.test.mjs passed!');
