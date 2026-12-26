// Shared gamification definitions: titles, retro 8x/9x effects, achievements, XP/level formulas, and VN time helpers.

export const LEADERBOARD_BUCKETS_COLLECTION = 'leaderboard_buckets';
export const LEADERBOARD_BUCKET_TTL_SECONDS = 60 * 60 * 24 * 60; // 60 days

export const RARITY_META = {
  common: { label: 'Thường', order: 1 },
  rare: { label: 'Hiếm', order: 2 },
  epic: { label: 'Sử Thi', order: 3 },
  legendary: { label: 'Huyền Thoại', order: 4 },
  mythic: { label: 'Độc Quyền', order: 5 },
  limited: { label: 'Limited', order: 6 },
};

export const TITLES = {
  title_newbie: {
    id: 'title_newbie',
    label: 'Khán Giả Mới',
    icon: '🎬',
    rarity: 'common',
    effectClass: 'uyn-title-common',
    description: 'Bước chân đầu tiên vào rạp chiếu Uynflix.',
  },
  title_binge_rookie: {
    id: 'title_binge_rookie',
    label: 'Mọt Phim',
    icon: '🍿',
    rarity: 'common',
    effectClass: 'uyn-title-common',
    description: 'Đạt mốc 5 giờ cày phim trên Uynflix.',
  },
  title_dedicated: {
    id: 'title_dedicated',
    label: 'Xem Có Tâm',
    icon: '✨',
    rarity: 'common',
    effectClass: 'uyn-title-common',
    description: 'Hoàn thành trọn vẹn tập phim đầu tiên.',
  },
  title_streak_3: {
    id: 'title_streak_3',
    label: 'Đều Như Vắt Chanh',
    icon: '🔥',
    rarity: 'common',
    effectClass: 'uyn-title-common',
    description: 'Giữ lửa truy cập Uynflix 3 ngày liên tiếp.',
  },
  title_binge_pro: {
    id: 'title_binge_pro',
    label: 'Thánh Cày Phim',
    icon: '⚡',
    rarity: 'rare',
    effectClass: 'uyn-title-gradient',
    description: 'Đạt mốc 25 giờ xem phim tích lũy.',
  },
  title_collector: {
    id: 'title_collector',
    label: 'Nhà Sưu Tầm',
    icon: '🎞️',
    rarity: 'rare',
    effectClass: 'uyn-title-gradient',
    description: 'Hoàn thành 10 bộ phim khác nhau.',
  },
  title_streak_7: {
    id: 'title_streak_7',
    label: 'Không Thể Cản Phá',
    icon: '🔥',
    rarity: 'rare',
    effectClass: 'uyn-title-neon-orange',
    description: 'Giữ chuỗi truy cập 7 ngày liên tiếp.',
  },
  title_wp_host: {
    id: 'title_wp_host',
    label: 'Chủ Rạp Tại Gia',
    icon: '🎟️',
    rarity: 'rare',
    effectClass: 'uyn-title-gradient',
    description: 'Tạo phòng Watch Party đầu tiên.',
  },
  title_director: {
    id: 'title_director',
    label: 'Đạo Diễn Trứ Danh',
    icon: '🏆',
    rarity: 'epic',
    effectClass: 'uyn-title-gold-shimmer',
    description: 'Hoàn thành 50 bộ phim khác nhau.',
  },
  title_night_owl: {
    id: 'title_night_owl',
    label: 'Cú Đêm Chính Hiệu',
    icon: '🌙',
    rarity: 'epic',
    effectClass: 'uyn-title-glitch',
    description: 'Cày phim trong khung giờ 0h – 4h sáng.',
  },
  title_marathon: {
    id: 'title_marathon',
    label: 'Chiến Thần Marathon',
    icon: '☄️',
    rarity: 'epic',
    effectClass: 'uyn-title-flame',
    description: 'Cày liên tục trên 3 giờ trong một ngày.',
  },
  title_wp_chat: {
    id: 'title_wp_chat',
    label: 'Thánh Tám Chuyện',
    icon: '💬',
    rarity: 'epic',
    effectClass: 'uyn-title-neon-blink',
    description: 'Gửi 20 tin nhắn trong phòng Watch Party.',
  },
  title_legend: {
    id: 'title_legend',
    label: 'Huyền Thoại Uynflix',
    icon: '🌌',
    rarity: 'legendary',
    effectClass: 'uyn-title-cosmic-legend',
    description: 'Đạt mốc 100 giờ xem phim tích lũy.',
  },
  title_streak_30: {
    id: 'title_streak_30',
    label: 'Bất Tử Chuỗi Ngày',
    icon: '✦',
    rarity: 'legendary',
    effectClass: 'uyn-title-sparkle-fire',
    description: 'Giữ chuỗi truy cập 30 ngày không nghỉ.',
  },
  title_wp_crowd: {
    id: 'title_wp_crowd',
    label: 'Siêu Tụ Tập',
    icon: '🎉',
    rarity: 'legendary',
    effectClass: 'uyn-title-party-emerald',
    description: 'Tham gia phòng Watch Party có từ 3 người trở lên.',
  },
  weekly_king: {
    id: 'weekly_king',
    label: 'Bá Chủ Cày Phim Tuần',
    icon: '👑',
    rarity: 'mythic',
    effectClass: 'uyn-title-weekly-king',
    description: 'Danh hiệu độc quyền cho Top #1 Thời lượng xem phim tuần này.',
    special: 'leaderboard',
  },
  weekly_xp_king: {
    id: 'weekly_xp_king',
    label: 'Quán Quân XP Tuần',
    icon: '⚡',
    rarity: 'mythic',
    effectClass: 'uyn-title-weekly-xp',
    description: 'Danh hiệu độc quyền cho Top #1 XP & Level tuần này.',
    special: 'leaderboard',
  },
  monthly_watch_king: {
    id: 'monthly_watch_king',
    label: 'Thống Lĩnh Cày Phim Tháng',
    icon: '🏆',
    rarity: 'mythic',
    effectClass: 'uyn-title-monthly-watch',
    description: 'Danh hiệu độc quyền cho Top #1 Thời lượng xem phim tháng này.',
    special: 'leaderboard',
  },
  monthly_xp_king: {
    id: 'monthly_xp_king',
    label: 'Bá Chủ XP Tháng',
    icon: '✦',
    rarity: 'mythic',
    effectClass: 'uyn-title-monthly-xp',
    description: 'Danh hiệu độc quyền cho Top #1 XP & Level tháng này.',
    special: 'leaderboard',
  },
  alltime_watch_king: {
    id: 'alltime_watch_king',
    label: 'Huyền Thoại Cày Phim',
    icon: '👑',
    rarity: 'mythic',
    effectClass: 'uyn-title-alltime-watch',
    description: 'Danh hiệu tối thượng cho Top #1 Tổng thời lượng xem mọi thời đại.',
    special: 'leaderboard',
  },
  alltime_xp_king: {
    id: 'alltime_xp_king',
    label: 'Đỉnh Cao Điện Ảnh',
    icon: '💎',
    rarity: 'mythic',
    effectClass: 'uyn-title-alltime-xp',
    description: 'Danh hiệu tối thượng cho Top #1 Tổng XP & Level mọi thời đại.',
    special: 'leaderboard',
  },
  admin_sovereign: {
    id: 'admin_sovereign',
    label: 'Khai Nguyên',
    icon: '⚡',
    rightIcon: '⚡',
    rarity: 'mythic',
    effectClass: 'uyn-title-admin-sovereign',
    description: 'Danh hiệu Hắc Kim Khai Nguyên độc quyền của Quản trị viên Uynflix.',
    special: 'admin',
  },
  limited_vo_iu_tung: {
    id: 'limited_vo_iu_tung',
    label: 'em iu',
    icon: '👑',
    rightIcon: '💖',
    rarity: 'limited',
    effectClass: 'uyn-title-vo-iu-tung',
    description: 'Danh hiệu Độc Bản Tối Thượng — Dành riêng cho người thương nhất của Tùng.',
    limited: true,
    special: 'limited',
  },
  limited_noel_2026: {
    id: 'limited_noel_2026',
    label: 'Thiên Thần Giáng Sinh',
    icon: '❄️',
    rightIcon: '🎄',
    rarity: 'limited',
    effectClass: 'uyn-title-noel-aurora',
    description: 'Danh hiệu Limited mùa Giáng Sinh — Tỏa sáng giữa đêm tuyết rơi.',
    limited: true,
    special: 'limited',
  },
  limited_tet_2027: {
    id: 'limited_tet_2027',
    label: 'Khai Xuân Đinh Mùi 2027',
    icon: '🏮',
    rightIcon: '🌸',
    rarity: 'limited',
    effectClass: 'uyn-title-tet-2027',
    description: 'Danh hiệu Limited Tết Đinh Mùi 2027 — Mở khóa khi nhận Lì Xì Tết trên Uynflix.',
    limited: true,
    special: 'limited',
  },
  limited_vip_founder: {
    id: 'limited_vip_founder',
    label: 'Khách VIP Danh Dự',
    icon: '💎',
    rightIcon: '✨',
    rarity: 'limited',
    effectClass: 'uyn-title-diamond-prism',
    description: 'Danh hiệu Limited dành riêng cho khách mời VIP đặc biệt của Uynflix.',
    limited: true,
    special: 'limited',
  },
  limited_soulmate: {
    id: 'limited_soulmate',
    label: 'Tri Kỷ Rạp Chiếu',
    icon: '🌙',
    rightIcon: '✨',
    rarity: 'limited',
    effectClass: 'uyn-title-starlight',
    description: 'Danh hiệu Limited dành tặng người bạn đồng hành đặc biệt.',
    limited: true,
    special: 'limited',
  },
};

export const LIMITED_TITLE_LIST = Object.values(TITLES).filter((t) => t.limited);
export const LIMITED_TITLE_IDS = LIMITED_TITLE_LIST.map((t) => t.id);

export const AVATAR_FRAMES = {
  frame_silver_moon: {
    id: 'frame_silver_moon',
    label: 'Ánh Trăng Bạc',
    rarity: 'rare',
    effectClass: 'uyn-frame-silver-moon',
    unlockLevel: 3,
    description: 'Mở khóa khi đạt Cấp 3 trên Uynflix.',
  },
  frame_neon_cinema: {
    id: 'frame_neon_cinema',
    label: 'Neon Rạp Đêm',
    rarity: 'epic',
    effectClass: 'uyn-frame-neon-cinema',
    unlockLevel: 6,
    description: 'Mở khóa khi đạt Cấp 6 trên Uynflix.',
  },
  frame_streak_fire: {
    id: 'frame_streak_fire',
    label: 'Lửa Cày Phim',
    rarity: 'epic',
    effectClass: 'uyn-frame-streak-fire',
    unlockAchievementId: 'streak_7',
    description: 'Mở khóa khi đạt thành tựu chuỗi 7 ngày xem phim liên tiếp.',
  },
  frame_golden_legend: {
    id: 'frame_golden_legend',
    label: 'Hoàng Kim Huyền Thoại',
    rarity: 'legendary',
    effectClass: 'uyn-frame-golden-legend',
    unlockLevel: 10,
    description: 'Mở khóa khi đạt Cấp 10 trên Uynflix.',
  },
  frame_cinema_reel: {
    id: 'frame_cinema_reel',
    label: 'Cuộn Phim Điện Ảnh',
    rarity: 'rare',
    effectClass: 'uyn-frame-cinema-reel',
    unlockAchievementId: 'first_watch',
    description: 'Khung cuộn phim 35mm cổ điển — Mở khóa khi đạt thành tựu Mở Màn.',
  },
  frame_sakura_katana: {
    id: 'frame_sakura_katana',
    label: 'Anh Đào Kiếm Khí',
    rarity: 'rare',
    effectClass: 'uyn-frame-sakura-katana',
    unlockAchievementId: 'watch_5h',
    description: 'Khung Anime kiếm khí hoa anh đào — Mở khóa khi tích lũy 5 giờ xem phim.',
  },
  frame_cyber_mecha: {
    id: 'frame_cyber_mecha',
    label: 'Giáp Cơ Khí Mecha',
    rarity: 'epic',
    effectClass: 'uyn-frame-cyber-mecha',
    unlockAchievementId: 'marathon_3h',
    description: 'Khung Anime Sci-Fi radar cơ khí — Mở khóa khi đạt thành tựu Marathon 3 giờ/ngày.',
  },
  frame_cursed_domain: {
    id: 'frame_cursed_domain',
    label: 'Lãnh Địa Chú Thuật',
    rarity: 'legendary',
    effectClass: 'uyn-frame-cursed-domain',
    unlockAchievementId: 'night_owl',
    description: 'Khung Anime chú lực hắc ám — Mở khóa khi đạt thành tựu Cú Đêm (0h – 4h sáng).',
  },
  frame_oscar_director: {
    id: 'frame_oscar_director',
    label: 'Đạo Diễn Đại Bậc Thầy',
    rarity: 'legendary',
    effectClass: 'uyn-frame-oscar-director',
    unlockAchievementId: 'complete_10',
    description: 'Khung Điện Ảnh thảm đỏ Art Deco — Mở khóa khi hoàn thành 10 bộ phim.',
  },
  frame_admin_sovereign: {
    id: 'frame_admin_sovereign',
    label: 'Hắc Kim Khai Nguyên',
    rarity: 'mythic',
    effectClass: 'uyn-frame-admin-sovereign',
    badge: '⚡',
    special: 'admin',
    description: 'Khung avatar Hắc Kim Khai Nguyên độc quyền của Quản trị viên Uynflix.',
  },
  frame_noel_wreath: {
    id: 'frame_noel_wreath',
    label: 'Vòng Nguyệt Quế Noel',
    rarity: 'limited',
    effectClass: 'uyn-frame-noel-wreath',
    badge: '🎄',
    limited: true,
    special: 'limited',
    description: 'Khung Limited mùa Giáng Sinh — Mở khóa khi nhận Quà Noel.',
  },
  frame_tet_2027: {
    id: 'frame_tet_2027',
    label: 'Hoa Mai Đón Tết 2027',
    rarity: 'limited',
    effectClass: 'uyn-frame-tet-2027',
    badge: '🏮',
    limited: true,
    special: 'limited',
    description: 'Khung Limited Tết Đinh Mùi 2027 — Mở khóa khi nhận Lì Xì Tết.',
  },
  frame_vo_iu_tung: {
    id: 'frame_vo_iu_tung',
    label: 'Hoàng Hậu Hoa Hồng',
    rarity: 'limited',
    effectClass: 'uyn-frame-vo-iu-tung',
    badge: '👑',
    bottomBadge: '💖',
    limited: true,
    special: 'limited',
    description: 'Khung Độc Bản Tối Thượng — Dành riêng cho Vợ iu của Tùng.',
  },
};

export const LIMITED_FRAME_LIST = Object.values(AVATAR_FRAMES).filter((f) => f.limited);
export const LIMITED_FRAME_IDS = LIMITED_FRAME_LIST.map((f) => f.id);

export function getAvatarFrameById(frameId) {
  if (!frameId || typeof frameId !== 'string') return null;
  return AVATAR_FRAMES[frameId] || null;
}

export function buildUnlockedFrameIds(
  unlockedAchievementIds = [],
  { level = 1, isAdmin = false, grantedFrameIds = [] } = {}
) {
  const achSet = new Set(unlockedAchievementIds || []);
  const set = new Set();

  for (const frame of Object.values(AVATAR_FRAMES)) {
    if (frame.limited) continue;
    if (frame.special === 'admin') {
      if (isAdmin) set.add(frame.id);
      continue;
    }
    if (typeof frame.unlockLevel === 'number' && level >= frame.unlockLevel) {
      set.add(frame.id);
    }
    if (frame.unlockAchievementId && achSet.has(frame.unlockAchievementId)) {
      set.add(frame.id);
    }
  }

  if (Array.isArray(grantedFrameIds)) {
    for (const frameId of grantedFrameIds) {
      if (typeof frameId === 'string' && AVATAR_FRAMES[frameId]) {
        set.add(frameId);
      }
    }
  }

  return Array.from(set);
}

export const NAME_COLOR_GROUPS = [
  {
    id: 'solid',
    label: 'Đơn sắc',
    subtitle: 'Tông neon & pastel tương phản cao — mở sẵn từ Cấp 1.',
  },
  {
    id: 'gradient',
    label: 'Chuyển sắc',
    subtitle: 'Dải màu chuyển mượt mở khóa dần theo Cấp độ & Thành tựu.',
  },
  {
    id: 'animated',
    label: 'Hiệu ứng đặc biệt',
    subtitle: 'Phát sáng Neon dịu mắt, Ánh kim quét ngang và Cầu vồng chuyển động.',
  },
];

export const NAME_COLORS = {
  solid_sakura: {
    id: 'solid_sakura',
    label: 'Hồng Phấn',
    group: 'solid',
    rarity: 'common',
    effectClass: 'uyn-name-solid-sakura',
    unlockLevel: 1,
    description: 'Mở sẵn cho tất cả thành viên từ Cấp 1.',
  },
  solid_cyan: {
    id: 'solid_cyan',
    label: 'Xanh Cyan',
    group: 'solid',
    rarity: 'common',
    effectClass: 'uyn-name-solid-cyan',
    unlockLevel: 1,
    description: 'Mở sẵn cho tất cả thành viên từ Cấp 1.',
  },
  solid_sunshine: {
    id: 'solid_sunshine',
    label: 'Vàng Nắng',
    group: 'solid',
    rarity: 'common',
    effectClass: 'uyn-name-solid-sunshine',
    unlockLevel: 1,
    description: 'Mở sẵn cho tất cả thành viên từ Cấp 1.',
  },
  solid_lavender: {
    id: 'solid_lavender',
    label: 'Tím Lavender',
    group: 'solid',
    rarity: 'common',
    effectClass: 'uyn-name-solid-lavender',
    unlockLevel: 1,
    description: 'Mở sẵn cho tất cả thành viên từ Cấp 1.',
  },
  solid_coral: {
    id: 'solid_coral',
    label: 'Đỏ San Hô',
    group: 'solid',
    rarity: 'common',
    effectClass: 'uyn-name-solid-coral',
    unlockLevel: 1,
    description: 'Mở sẵn cho tất cả thành viên từ Cấp 1.',
  },
  solid_mint: {
    id: 'solid_mint',
    label: 'Xanh Bạc Hà',
    group: 'solid',
    rarity: 'common',
    effectClass: 'uyn-name-solid-mint',
    unlockLevel: 1,
    description: 'Mở sẵn cho tất cả thành viên từ Cấp 1.',
  },
  grad_sunset: {
    id: 'grad_sunset',
    label: 'Hoàng Hôn',
    group: 'gradient',
    rarity: 'rare',
    effectClass: 'uyn-name-grad-sunset',
    unlockLevel: 2,
    description: 'Mở khóa khi đạt Cấp 2 trên Uynflix.',
  },
  grad_candy: {
    id: 'grad_candy',
    label: 'Kẹo Ngọt',
    group: 'gradient',
    rarity: 'rare',
    effectClass: 'uyn-name-grad-candy',
    unlockAchievementId: 'first_watch',
    description: 'Mở khóa khi đạt thành tựu Mở Màn (xem 10 phút đầu tiên).',
  },
  grad_aurora: {
    id: 'grad_aurora',
    label: 'Bắc Cực Quang',
    group: 'gradient',
    rarity: 'rare',
    effectClass: 'uyn-name-grad-aurora',
    unlockLevel: 4,
    description: 'Mở khóa khi đạt Cấp 4 trên Uynflix.',
  },
  grad_gold: {
    id: 'grad_gold',
    label: 'Hoàng Kim',
    group: 'gradient',
    rarity: 'epic',
    effectClass: 'uyn-name-grad-gold',
    unlockAchievementId: 'watch_5h',
    description: 'Mở khóa khi tích lũy 5 giờ xem phim trên Uynflix.',
  },
  grad_cyberpunk: {
    id: 'grad_cyberpunk',
    label: 'Cyberpunk',
    group: 'gradient',
    rarity: 'epic',
    effectClass: 'uyn-name-grad-cyberpunk',
    unlockLevel: 6,
    description: 'Mở khóa khi đạt Cấp 6 trên Uynflix.',
  },
  fx_neon_pink: {
    id: 'fx_neon_pink',
    label: 'Neon Hồng',
    group: 'animated',
    rarity: 'epic',
    effectClass: 'uyn-name-neon-pink',
    unlockAchievementId: 'streak_3',
    description: 'Phát sáng Neon hồng dịu mắt — Mở khóa khi đạt chuỗi 3 ngày liên tiếp.',
  },
  fx_neon_ice: {
    id: 'fx_neon_ice',
    label: 'Neon Xanh Băng',
    group: 'animated',
    rarity: 'epic',
    effectClass: 'uyn-name-neon-ice',
    unlockLevel: 7,
    description: 'Phát sáng Neon xanh băng — Mở khóa khi đạt Cấp 7 trên Uynflix.',
  },
  fx_neon_fire: {
    id: 'fx_neon_fire',
    label: 'Neon Lửa Đỏ',
    group: 'animated',
    rarity: 'epic',
    effectClass: 'uyn-name-neon-fire',
    unlockAchievementId: 'streak_7',
    description: 'Phát sáng Neon lửa đỏ — Mở khóa khi đạt chuỗi 7 ngày xem phim liên tiếp.',
  },
  fx_gold_shimmer: {
    id: 'fx_gold_shimmer',
    label: 'Ánh Kim Lấp Lánh',
    group: 'animated',
    rarity: 'legendary',
    effectClass: 'uyn-name-gold-shimmer',
    unlockAchievementId: 'complete_10',
    description: 'Ánh sáng kim loại quét ngang chữ — Mở khóa khi hoàn thành 10 bộ phim.',
  },
  fx_rainbow: {
    id: 'fx_rainbow',
    label: 'Cầu Vồng Chuyển Động',
    group: 'animated',
    rarity: 'legendary',
    effectClass: 'uyn-name-rainbow',
    unlockLevel: 10,
    description: 'Gradient cầu vồng chảy mượt liên tục — Mở khóa khi đạt Cấp 10 trên Uynflix.',
  },
};

export function getNameColorById(colorId) {
  if (!colorId || typeof colorId !== 'string') return null;
  return NAME_COLORS[colorId] || null;
}

export function buildUnlockedNameColorIds(
  unlockedAchievementIds = [],
  { level = 1, isAdmin = false } = {}
) {
  if (isAdmin) {
    return Object.keys(NAME_COLORS);
  }

  const achSet = new Set(unlockedAchievementIds || []);
  const set = new Set();

  for (const preset of Object.values(NAME_COLORS)) {
    if (typeof preset.unlockLevel === 'number' && level >= preset.unlockLevel) {
      set.add(preset.id);
    }
    if (preset.unlockAchievementId && achSet.has(preset.unlockAchievementId)) {
      set.add(preset.id);
    }
  }

  return Array.from(set);
}

export const PROFILE_CARD_THEMES = {
  card_midnight: {
    id: 'card_midnight',
    label: 'Rạp Đêm Cổ Điển',
    rarity: 'common',
    unlockLevel: 1,
    description: 'Phong cách rạp chiếu tối giản sang trọng — mở sẵn cho mọi thành viên từ Cấp 1.',
    cardClass: 'uyn-card-shell border-white/15 bg-gradient-to-b from-[#171526] via-[#101018] to-[#0b0d14] shadow-[0_24px_64px_rgba(0,0,0,0.65)]',
    bannerClass: 'bg-gradient-to-r from-indigo-950 via-slate-900 to-zinc-900',
    glowPrimary: 'bg-indigo-500/25',
    glowSecondary: 'bg-cyan-400/15',
    ringClass: 'ring-white/20',
    accentTextClass: 'text-cyan-300',
    statClass: 'border-white/10 bg-white/[0.04]',
    ctaClass: 'border-sky-400/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25',
  },
  card_cyber_neon: {
    id: 'card_cyber_neon',
    label: 'Cyberpunk Neon',
    rarity: 'rare',
    unlockLevel: 2,
    description: 'Lưới neon tím-cyan phát sáng đậm chất Sci-Fi — mở khóa khi đạt Cấp 2.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-cyber border-transparent bg-gradient-to-b from-[#151030] via-[#0c1224] to-[#080c17] shadow-[0_0_42px_rgba(34,211,238,0.28),0_24px_60px_rgba(0,0,0,0.72)]',
    bannerClass: 'uyn-card-banner-cyber uyn-card-sheen',
    glowPrimary: 'bg-cyan-400/35',
    glowSecondary: 'bg-fuchsia-500/30',
    ringClass: 'ring-cyan-400/70',
    accentTextClass: 'text-cyan-300',
    statClass: 'border-cyan-400/25 bg-cyan-950/30',
    ctaClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25',
  },
  card_sakura_mist: {
    id: 'card_sakura_mist',
    label: 'Sương Hoa Anh Đào',
    rarity: 'rare',
    unlockAchievementId: 'first_watch',
    description: 'Khung hồng anh đào lung linh chuẩn Anime — mở khóa khi đạt thành tựu Mở Màn.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-sakura border-transparent bg-gradient-to-b from-[#281226] via-[#18101e] to-[#110c16] shadow-[0_0_42px_rgba(244,114,182,0.28),0_24px_60px_rgba(0,0,0,0.72)]',
    bannerClass: 'uyn-card-banner-sakura uyn-card-sheen',
    glowPrimary: 'bg-pink-400/35',
    glowSecondary: 'bg-rose-400/25',
    ringClass: 'ring-pink-400/70',
    accentTextClass: 'text-pink-300',
    statClass: 'border-pink-400/25 bg-pink-950/30',
    ctaClass: 'border-pink-400/45 bg-pink-500/15 text-pink-200 hover:bg-pink-500/25',
  },
  card_sunset_cinema: {
    id: 'card_sunset_cinema',
    label: 'Hoàng Hôn Điện Ảnh',
    rarity: 'rare',
    unlockLevel: 4,
    description: 'Ánh chiều tà cam-tím rực rỡ như poster phim kinh điển — mở khóa khi đạt Cấp 4.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-sunset border-transparent bg-gradient-to-b from-[#29171b] via-[#19111d] to-[#110d15] shadow-[0_0_42px_rgba(251,146,60,0.28),0_24px_60px_rgba(0,0,0,0.72)]',
    bannerClass: 'uyn-card-banner-sunset uyn-card-sheen',
    glowPrimary: 'bg-amber-400/30',
    glowSecondary: 'bg-rose-500/28',
    ringClass: 'ring-amber-400/65',
    accentTextClass: 'text-amber-300',
    statClass: 'border-amber-400/25 bg-amber-950/25',
    ctaClass: 'border-amber-400/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
  },
  card_emerald_aurora: {
    id: 'card_emerald_aurora',
    label: 'Cực Quang Ngọc Lục',
    rarity: 'epic',
    unlockAchievementId: 'streak_3',
    description: 'Dải cực quang xanh ngọc chuyển động huyền ảo — mở khóa khi đạt Giữ Lửa 3 Ngày.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-aurora border-transparent bg-gradient-to-b from-[#0d2623] via-[#0c1a1c] to-[#081014] shadow-[0_0_46px_rgba(52,211,153,0.3),0_24px_60px_rgba(0,0,0,0.72)]',
    bannerClass: 'uyn-card-banner-aurora uyn-card-sheen',
    glowPrimary: 'bg-emerald-400/35',
    glowSecondary: 'bg-teal-400/28',
    ringClass: 'ring-emerald-400/75',
    accentTextClass: 'text-emerald-300',
    statClass: 'border-emerald-400/25 bg-emerald-950/30',
    ctaClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25',
  },
  card_crimson_ember: {
    id: 'card_crimson_ember',
    label: 'Hỏa Diệm Marathon',
    rarity: 'epic',
    unlockAchievementId: 'marathon_3h',
    description: 'Khung lửa đỏ rực kèm tàn lửa cho chiến thần cày phim — mở khóa khi đạt Marathon 3h/ngày.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-ember border-transparent bg-gradient-to-b from-[#2e1111] via-[#1c0d10] to-[#12090c] shadow-[0_0_48px_rgba(249,115,22,0.34),0_24px_60px_rgba(0,0,0,0.75)]',
    bannerClass: 'uyn-card-banner-ember uyn-card-sheen',
    glowPrimary: 'bg-orange-500/35',
    glowSecondary: 'bg-red-500/30',
    ringClass: 'ring-orange-400/75',
    accentTextClass: 'text-orange-300',
    statClass: 'border-orange-400/25 bg-orange-950/30',
    ctaClass: 'border-orange-400/45 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25',
  },
  card_cosmic_gold: {
    id: 'card_cosmic_gold',
    label: 'Hoàng Kim Vũ Trụ',
    rarity: 'legendary',
    unlockLevel: 8,
    description: 'Ánh sao vũ trụ & tia quét vàng hoàng kim — mở khóa khi đạt Cấp 8.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-cosmic border-transparent bg-gradient-to-b from-[#281f0e] via-[#17121b] to-[#0d0c12] shadow-[0_0_52px_rgba(250,204,21,0.36),0_24px_64px_rgba(0,0,0,0.78)]',
    bannerClass: 'uyn-card-banner-cosmic uyn-card-sheen',
    glowPrimary: 'bg-yellow-400/35',
    glowSecondary: 'bg-purple-500/30',
    ringClass: 'ring-yellow-400/80',
    accentTextClass: 'text-yellow-300',
    statClass: 'border-yellow-400/30 bg-yellow-950/25',
    ctaClass: 'border-yellow-400/50 bg-yellow-500/15 text-yellow-200 hover:bg-yellow-500/25',
  },
  card_admin_sovereign: {
    id: 'card_admin_sovereign',
    label: 'Hắc Kim Khai Nguyên',
    rarity: 'mythic',
    special: 'admin',
    description: 'Khung & nền thẻ Hắc Kim ánh kim chuyển động độc quyền của Quản trị viên Uynflix.',
    cardClass: 'uyn-card-shell uyn-card-frame uyn-card-frame-sovereign border-transparent bg-gradient-to-b from-[#231b0b] via-[#121015] to-[#09090c] shadow-[0_0_56px_rgba(251,191,36,0.4),0_24px_64px_rgba(0,0,0,0.82)]',
    bannerClass: 'uyn-card-banner-sovereign uyn-card-sheen',
    glowPrimary: 'bg-amber-400/40',
    glowSecondary: 'bg-yellow-300/25',
    ringClass: 'ring-amber-300/85',
    accentTextClass: 'text-amber-300',
    statClass: 'border-amber-300/30 bg-amber-950/30',
    ctaClass: 'border-amber-300/55 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30',
  },
};

export function getProfileCardThemeById(themeId) {
  if (!themeId || typeof themeId !== 'string') return PROFILE_CARD_THEMES.card_midnight;
  return PROFILE_CARD_THEMES[themeId] || PROFILE_CARD_THEMES.card_midnight;
}

export function buildUnlockedCardThemeIds(
  unlockedAchievementIds = [],
  { level = 1, isAdmin = false } = {}
) {
  if (isAdmin) {
    return Object.keys(PROFILE_CARD_THEMES);
  }
  const achSet = new Set(unlockedAchievementIds || []);
  const set = new Set();

  for (const item of Object.values(PROFILE_CARD_THEMES)) {
    if (item.special === 'admin') continue;
    if (typeof item.unlockLevel === 'number' && level >= item.unlockLevel) {
      set.add(item.id);
    }
    if (item.unlockAchievementId && achSet.has(item.unlockAchievementId)) {
      set.add(item.id);
    }
  }

  return Array.from(set);
}

export const ACHIEVEMENTS = [
  {
    id: 'first_watch',
    name: 'Mở Màn',
    description: 'Xem ít nhất 10 phút đầu tiên trên Uynflix',
    category: 'watch',
    xp: 50,
    titleId: 'title_newbie',
    target: 600,
    unit: 'phút',
    formatValue: (v) => Math.floor(v / 60),
    formatTarget: () => 10,
    getValue: (s) => s.totalWatchSeconds || 0,
  },
  {
    id: 'watch_5h',
    name: 'Mọt Phim Tập Sự',
    description: 'Tích lũy 5 giờ xem phim',
    category: 'watch',
    xp: 100,
    titleId: 'title_binge_rookie',
    target: 5 * 3600,
    unit: 'giờ',
    formatValue: (v) => +(v / 3600).toFixed(1),
    formatTarget: () => 5,
    getValue: (s) => s.totalWatchSeconds || 0,
  },
  {
    id: 'watch_25h',
    name: 'Nghiện Phim Nặng',
    description: 'Tích lũy 25 giờ xem phim',
    category: 'watch',
    xp: 200,
    titleId: 'title_binge_pro',
    target: 25 * 3600,
    unit: 'giờ',
    formatValue: (v) => +(v / 3600).toFixed(1),
    formatTarget: () => 25,
    getValue: (s) => s.totalWatchSeconds || 0,
  },
  {
    id: 'watch_100h',
    name: 'Truyền Thuyết Rạp Chiếu',
    description: 'Tích lũy 100 giờ xem phim',
    category: 'watch',
    xp: 350,
    titleId: 'title_legend',
    target: 100 * 3600,
    unit: 'giờ',
    formatValue: (v) => +(v / 3600).toFixed(1),
    formatTarget: () => 100,
    getValue: (s) => s.totalWatchSeconds || 0,
  },
  {
    id: 'complete_1',
    name: 'Không Bỏ Dở',
    description: 'Xem xong trọn vẹn 1 tập hoặc bộ phim (>= 85%)',
    category: 'watch',
    xp: 60,
    titleId: 'title_dedicated',
    target: 1,
    unit: 'tập',
    formatValue: (v) => v,
    formatTarget: () => 1,
    getValue: (s) => s.completedEpisodesCount || 0,
  },
  {
    id: 'complete_10',
    name: 'Chinh Phục 10 Bộ',
    description: 'Hoàn thành 10 bộ phim khác nhau',
    category: 'watch',
    xp: 180,
    titleId: 'title_collector',
    target: 10,
    unit: 'phim',
    formatValue: (v) => v,
    formatTarget: () => 10,
    getValue: (s) => s.completedMoviesCount || 0,
  },
  {
    id: 'complete_50',
    name: 'Chinh Phục 50 Bộ',
    description: 'Hoàn thành 50 bộ phim khác nhau',
    category: 'watch',
    xp: 350,
    titleId: 'title_director',
    target: 50,
    unit: 'phim',
    formatValue: (v) => v,
    formatTarget: () => 50,
    getValue: (s) => s.completedMoviesCount || 0,
  },
  {
    id: 'night_owl',
    name: 'Cú Đêm',
    description: 'Xem phim trong khung giờ 0h – 4h sáng (giờ VN)',
    category: 'habit',
    xp: 120,
    titleId: 'title_night_owl',
    target: 1,
    unit: 'lần',
    formatValue: (v) => v,
    formatTarget: () => 1,
    getValue: (s) => (s.nightOwlCount || 0),
  },
  {
    id: 'marathon_3h',
    name: 'Marathon Cuối Tuần',
    description: 'Xem tổng cộng từ 3 giờ trở lên trong cùng 1 ngày',
    category: 'habit',
    xp: 180,
    titleId: 'title_marathon',
    target: 3 * 3600,
    unit: 'giờ',
    formatValue: (v) => +(v / 3600).toFixed(1),
    formatTarget: () => 3,
    getValue: (s) => s.maxDailyWatchSeconds || 0,
  },
  {
    id: 'streak_3',
    name: 'Giữ Lửa 3 Ngày',
    description: 'Xem phim 3 ngày liên tiếp',
    category: 'habit',
    xp: 80,
    titleId: 'title_streak_3',
    target: 3,
    unit: 'ngày',
    formatValue: (v) => v,
    formatTarget: () => 3,
    getValue: (s) => s.longestStreak || 0,
  },
  {
    id: 'streak_7',
    name: 'Giữ Lửa 7 Ngày',
    description: 'Xem phim 7 ngày liên tiếp',
    category: 'habit',
    xp: 180,
    titleId: 'title_streak_7',
    target: 7,
    unit: 'ngày',
    formatValue: (v) => v,
    formatTarget: () => 7,
    getValue: (s) => s.longestStreak || 0,
  },
  {
    id: 'streak_30',
    name: 'Giữ Lửa 30 Ngày',
    description: 'Xem phim 30 ngày liên tiếp không nghỉ',
    category: 'habit',
    xp: 400,
    titleId: 'title_streak_30',
    target: 30,
    unit: 'ngày',
    formatValue: (v) => v,
    formatTarget: () => 30,
    getValue: (s) => s.longestStreak || 0,
  },
  {
    id: 'wp_host',
    name: 'Chủ Xị',
    description: 'Tạo phòng Watch Party đầu tiên',
    category: 'party',
    xp: 80,
    titleId: 'title_wp_host',
    target: 1,
    unit: 'phòng',
    formatValue: (v) => v,
    formatTarget: () => 1,
    getValue: (s) => s.roomsHosted || 0,
  },
  {
    id: 'wp_chat_20',
    name: 'Hoạt Náo Viên',
    description: 'Gửi 20 tin nhắn trong phòng Watch Party',
    category: 'party',
    xp: 140,
    titleId: 'title_wp_chat',
    target: 20,
    unit: 'tin',
    formatValue: (v) => v,
    formatTarget: () => 20,
    getValue: (s) => s.chatMessagesSent || 0,
  },
  {
    id: 'wp_crowd_3',
    name: 'Hội Đồng Xem Phim',
    description: 'Ở trong phòng Watch Party có từ 3 người trở lên',
    category: 'party',
    xp: 220,
    titleId: 'title_wp_crowd',
    target: 3,
    unit: 'người',
    formatValue: (v) => v,
    formatTarget: () => 3,
    getValue: (s) => s.maxPartySize || 0,
  },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export function getTitleById(titleId) {
  if (!titleId || typeof titleId !== 'string') return null;
  return TITLES[titleId] || null;
}

export function getRankName(level) {
  if (level >= 25) return 'Huyền Thoại Điện Ảnh';
  if (level >= 15) return 'Đạo Diễn';
  if (level >= 10) return 'Nhà Phê Bình';
  if (level >= 6) return 'Tín Đồ Điện Ảnh';
  if (level >= 3) return 'Mọt Phim';
  return 'Khán Giả Mới';
}

export function computeLevelInfo(rawXp) {
  const xp = Math.max(0, Math.floor(Number(rawXp) || 0));
  const level = Math.floor(Math.sqrt(xp / 60)) + 1;
  const currentLevelMinXp = 60 * (level - 1) * (level - 1);
  const nextLevelMinXp = 60 * level * level;
  const span = Math.max(1, nextLevelMinXp - currentLevelMinXp);
  const intoLevel = Math.max(0, xp - currentLevelMinXp);
  const progressPct = Math.min(100, Math.round((intoLevel / span) * 100));

  return {
    xp,
    level,
    rankName: getRankName(level),
    currentLevelMinXp,
    nextLevelMinXp,
    xpIntoLevel: intoLevel,
    xpNeededForNext: Math.max(0, nextLevelMinXp - xp),
    progressPct,
  };
}

export function formatWatchDuration(totalSeconds) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (sec < 60) return `${sec} giây`;
  const totalMinutes = Math.floor(sec / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} phút`;
  if (minutes === 0) return `${hours} giờ`;
  return `${hours}g ${minutes}p`;
}

// --- Vietnam timezone (UTC+7) period helpers ---
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function toVietnamDate(date = new Date()) {
  const ms = date instanceof Date ? date.getTime() : new Date(date).getTime();
  return new Date(ms + VN_OFFSET_MS);
}

export function getVietnamDateKey(date = new Date()) {
  const d = toVietnamDate(date);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getVietnamYesterdayKey(date = new Date()) {
  const ms = (date instanceof Date ? date.getTime() : new Date(date).getTime()) - 86400000;
  return getVietnamDateKey(new Date(ms));
}

export function getVietnamHour(date = new Date()) {
  return toVietnamDate(date).getUTCHours();
}

export function getVietnamMonthKey(date = new Date()) {
  const d = toVietnamDate(date);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `month:${y}-${m}`;
}

export function getVietnamWeekKey(date = new Date()) {
  const d = toVietnamDate(date);
  const tmp = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);
  return `week:${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export const LEADERBOARD_TITLE_BY_SLOT = {
  'week:watchSeconds': 'weekly_king',
  'week:xp': 'weekly_xp_king',
  'month:watchSeconds': 'monthly_watch_king',
  'month:xp': 'monthly_xp_king',
  'all:watchSeconds': 'alltime_watch_king',
  'all:xp': 'alltime_xp_king',
};

export const LEADERBOARD_TITLE_IDS = new Set(Object.values(LEADERBOARD_TITLE_BY_SLOT));

export function getLeaderboardTitleId(period = 'week', metric = 'watchSeconds') {
  return LEADERBOARD_TITLE_BY_SLOT[`${period}:${metric}`] || 'weekly_king';
}

export function resolveUserLeaderboardTitles(email, crownHolders) {
  if (!email || typeof email !== 'string' || !crownHolders || typeof crownHolders !== 'object') {
    return [];
  }
  const normalized = email.trim().toLowerCase();
  if (!normalized) return [];
  const held = [];
  for (const [slot, titleId] of Object.entries(LEADERBOARD_TITLE_BY_SLOT)) {
    const holder = crownHolders[slot];
    if (typeof holder === 'string' && holder.trim().toLowerCase() === normalized) {
      held.push(titleId);
    }
  }
  return held;
}

export function buildUnlockedTitleIds(
  unlockedAchievementIds = [],
  { isAdmin = false, isWeeklyKing = false, leaderboardTitleIds = [], grantedTitleIds = [] } = {}
) {
  const set = new Set();
  for (const achId of unlockedAchievementIds) {
    const ach = ACHIEVEMENT_MAP[achId];
    if (ach?.titleId && TITLES[ach.titleId]) {
      set.add(ach.titleId);
    }
  }
  if (Array.isArray(grantedTitleIds)) {
    for (const titleId of grantedTitleIds) {
      if (typeof titleId === 'string' && TITLES[titleId]) {
        set.add(titleId);
      }
    }
  }
  if (Array.isArray(leaderboardTitleIds)) {
    for (const titleId of leaderboardTitleIds) {
      if (typeof titleId === 'string' && LEADERBOARD_TITLE_IDS.has(titleId)) {
        set.add(titleId);
      }
    }
  }
  if (isWeeklyKing) set.add('weekly_king');
  if (isAdmin) set.add('admin_sovereign');
  return Array.from(set);
}

/**
 * Deduplicate and normalize the 2 weekly Top #1 winners (watchSeconds #1 and xp #1).
 * Returns 0, 1 (if same user holds both), or 2 unique lowercase emails.
 */
export function resolveWeeklyKingEmails({ watchTopEmail = null, xpTopEmail = null } = {}) {
  const set = new Set();
  for (const raw of [watchTopEmail, xpTopEmail]) {
    if (typeof raw === 'string') {
      const normalized = raw.trim().toLowerCase();
      if (normalized) set.add(normalized);
    }
  }
  return Array.from(set);
}

export function isUserWeeklyKing(email, weeklyKingEmails) {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized || !weeklyKingEmails) return false;
  if (weeklyKingEmails instanceof Set) return weeklyKingEmails.has(normalized);
  if (Array.isArray(weeklyKingEmails)) {
    return weeklyKingEmails.some((e) => typeof e === 'string' && e.trim().toLowerCase() === normalized);
  }
  if (typeof weeklyKingEmails === 'string') {
    return weeklyKingEmails.trim().toLowerCase() === normalized;
  }
  return false;
}

/**
 * Strip stale leaderboard crown equippedTitleId when a user no longer holds that #1 spot.
 */
export function sanitizeLeaderboardEquippedTitle(
  equippedTitleId,
  { isWeeklyKing = false, leaderboardTitleIds = null, isAdmin = false } = {}
) {
  let resolved = equippedTitleId || null;
  if (resolved && LEADERBOARD_TITLE_IDS.has(resolved)) {
    if (Array.isArray(leaderboardTitleIds) || leaderboardTitleIds instanceof Set) {
      const heldSet = leaderboardTitleIds instanceof Set ? leaderboardTitleIds : new Set(leaderboardTitleIds);
      if (!heldSet.has(resolved)) {
        resolved = null;
      }
    } else if (resolved === 'weekly_king' && !isWeeklyKing) {
      resolved = null;
    } else if (resolved !== 'weekly_king') {
      resolved = null;
    }
  }
  if (!resolved && isAdmin) {
    return 'admin_sovereign';
  }
  return resolved;
}

/**
 * Compute client-side rank-up hint from already-fetched leaderboard data (zero extra API/DB calls).
 */
export function computeRankUpHint({ myStanding, entries = [], metric = 'watchSeconds' } = {}) {
  if (!myStanding || myStanding.hidden || !Number.isFinite(myStanding.rank) || myStanding.rank < 1) {
    return null;
  }
  if (myStanding.rank === 1) {
    return {
      isLeader: true,
      targetRank: 1,
      text: 'Đang dẫn đầu bảng xếp hạng!',
    };
  }
  const targetRank = myStanding.rank - 1;
  const above = Array.isArray(entries) ? entries.find((e) => e && e.rank === targetRank) : null;
  if (!above) return null;

  if (metric === 'xp') {
    const diff = Math.max(1, Math.floor((Number(above.xp) || 0) - (Number(myStanding.xp) || 0)));
    return {
      isLeader: false,
      targetRank,
      text: `Cần thêm ${diff.toLocaleString('vi-VN')} XP để vượt #${targetRank}`,
    };
  }

  const rawDiff = Math.floor((Number(above.watchSeconds) || 0) - (Number(myStanding.watchSeconds) || 0));
  const durationLabel = rawDiff < 60 ? '1 phút' : formatWatchDuration(rawDiff);
  return {
    isLeader: false,
    targetRank,
    text: `Xem thêm ${durationLabel} nữa để vượt #${targetRank}`,
  };
}
