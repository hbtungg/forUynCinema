import crypto from 'node:crypto';

export const WATCH_PARTY_TTL_SECONDS = 14400; // 4 hours
export const WATCH_PARTY_PARTICIPANT_TTL_MS = 25000; // 25s active presence window
export const WATCH_PARTY_MAX_MESSAGE_LENGTH = 200;
export const WATCH_PARTY_MAX_HISTORY = 100;
export const WATCH_PARTY_MESSAGE_COOLDOWN_MS = 1500;
export const WATCH_ROOMS_COLLECTION = 'watch_rooms';
export const WATCH_ROOM_MESSAGES_COLLECTION = 'watch_room_messages';

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_LENGTH = 6;
const ROOM_CODE_REGEX = /^[A-Z0-9]{6}$/;

export function normalizeRoomCode(value) {
  if (typeof value !== 'string') return '';
  const code = value.trim().toUpperCase();
  return ROOM_CODE_REGEX.test(code) ? code : '';
}

export function generateRoomCode() {
  const bytes = crypto.randomBytes(ROOM_CODE_LENGTH);
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i += 1) {
    code += ROOM_CODE_ALPHABET[bytes[i] % ROOM_CODE_ALPHABET.length];
  }
  return code;
}

export function sanitizeText(value, maxLen = 200) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeMessageContent(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizePlaybackTime(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, 86400);
}

export function isRoomHost(room, user) {
  if (!room || !user) return false;
  if (room.hostId && user.id && room.hostId === user.id) return true;
  if (room.hostEmail && user.email && room.hostEmail === user.email.trim().toLowerCase()) return true;
  return false;
}

export function toParticipantKey(userId) {
  const raw = typeof userId === 'string' && userId.trim() ? userId.trim() : 'guest';
  return Buffer.from(raw, 'utf8').toString('hex').slice(0, 48);
}

export function serializeParticipants(room, nowMs = Date.now()) {
  const map = room?.participants;
  if (!map || typeof map !== 'object') return [];
  const active = [];
  for (const entry of Object.values(map)) {
    if (!entry || typeof entry !== 'object' || !entry.id) continue;
    const seenMs = entry.lastSeenAt ? new Date(entry.lastSeenAt).getTime() : 0;
    if (!Number.isFinite(seenMs) || nowMs - seenMs > WATCH_PARTY_PARTICIPANT_TTL_MS) continue;
    active.push({
      id: String(entry.id),
      name: sanitizeText(entry.name || 'Thành viên', 60) || 'Thành viên',
      nameColorId: typeof entry.nameColorId === 'string' ? entry.nameColorId : null,
      isHost: Boolean(room.hostId && entry.id === room.hostId),
    });
  }
  active.sort((a, b) => {
    if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
    return a.name.localeCompare(b.name, 'vi');
  });
  return active;
}

export function serializeRoom(room, user = null) {
  if (!room) return null;
  const playback = room.playback || {};
  const participants = serializeParticipants(room);
  return {
    roomCode: room.roomCode,
    hostId: room.hostId,
    hostName: room.hostName || 'Chủ phòng',
    isHost: user ? isRoomHost(room, user) : false,
    movieSlug: room.movieSlug,
    movieName: room.movieName || '',
    episodeSlug: room.episodeSlug || '',
    provider: room.provider || 'auto',
    serverName: room.serverName || '',
    participants,
    viewerCount: participants.length,
    playback: {
      isPlaying: Boolean(playback.isPlaying),
      currentTime: sanitizePlaybackTime(playback.currentTime),
      seq: Number.isFinite(Number(playback.seq)) ? Math.max(0, Math.floor(Number(playback.seq))) : 0,
      countdownAt: playback.countdownAt
        ? (playback.countdownAt instanceof Date
          ? playback.countdownAt.toISOString()
          : new Date(playback.countdownAt).toISOString())
        : null,
      updatedAt: playback.updatedAt instanceof Date
        ? playback.updatedAt.toISOString()
        : new Date(playback.updatedAt || Date.now()).toISOString(),
    },
    lastActiveAt: room.lastActiveAt instanceof Date
      ? room.lastActiveAt.toISOString()
      : new Date(room.lastActiveAt || Date.now()).toISOString(),
  };
}

export const DANMAKU_COLOR_PRESETS = [
  { id: 'white', label: 'Trắng', hex: '#ffffff' },
  { id: 'gold', label: 'Vàng Kim', hex: '#fde047' },
  { id: 'pink', label: 'Hồng Neon', hex: '#f472b6' },
  { id: 'cyan', label: 'Xanh Cyan', hex: '#22d3ee' },
  { id: 'emerald', label: 'Xanh Ngọc', hex: '#34d399' },
  { id: 'violet', label: 'Tím Pastel', hex: '#c084fc' },
  { id: 'rose', label: 'Đỏ Noel', hex: '#fb7185' },
];

const VALID_DANMAKU_HEX = new Set(DANMAKU_COLOR_PRESETS.map((c) => c.hex));
const VALID_DANMAKU_SIZES = new Set(['sm', 'md', 'lg']);
const VALID_DANMAKU_MODES = new Set(['pill', 'clean']);

export const DEFAULT_DANMAKU_STYLE = {
  color: '#ffffff',
  size: 'md',
  mode: 'pill',
};

export function sanitizeDanmakuStyle(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_DANMAKU_STYLE };
  const color = typeof raw.color === 'string' && VALID_DANMAKU_HEX.has(raw.color.toLowerCase())
    ? raw.color.toLowerCase()
    : DEFAULT_DANMAKU_STYLE.color;
  const size = typeof raw.size === 'string' && VALID_DANMAKU_SIZES.has(raw.size)
    ? raw.size
    : DEFAULT_DANMAKU_STYLE.size;
  const mode = typeof raw.mode === 'string' && VALID_DANMAKU_MODES.has(raw.mode)
    ? raw.mode
    : DEFAULT_DANMAKU_STYLE.mode;
  return { color, size, mode };
}

export function serializeMessage(doc) {
  return {
    id: doc._id ? String(doc._id) : `${doc.roomCode}-${new Date(doc.createdAt).getTime()}`,
    roomCode: doc.roomCode,
    userId: doc.userId,
    userName: doc.userName || 'Thành viên',
    userTitleId: doc.userTitleId || null,
    userFrameId: doc.userFrameId || null,
    userNameColorId: doc.userNameColorId || null,
    userAvatarUrl: doc.userAvatarUrl || null,
    isAdmin: Boolean(doc.isAdmin),
    content: doc.content,
    danmakuStyle: sanitizeDanmakuStyle(doc.danmakuStyle),
    createdAt: doc.createdAt instanceof Date
      ? doc.createdAt.toISOString()
      : new Date(doc.createdAt || Date.now()).toISOString(),
  };
}

export async function ensureWatchPartyIndexes(db) {
  await Promise.all([
    db.collection(WATCH_ROOMS_COLLECTION).createIndex(
      { roomCode: 1 },
      { unique: true, name: 'watch_rooms_code_unique' }
    ),
    db.collection(WATCH_ROOMS_COLLECTION).createIndex(
      { lastActiveAt: 1 },
      { expireAfterSeconds: WATCH_PARTY_TTL_SECONDS, name: 'watch_rooms_ttl_lastActiveAt' }
    ),
    db.collection(WATCH_ROOM_MESSAGES_COLLECTION).createIndex(
      { roomCode: 1, createdAt: 1 },
      { name: 'watch_room_messages_code_createdAt' }
    ),
    db.collection(WATCH_ROOM_MESSAGES_COLLECTION).createIndex(
      { roomCode: 1, userId: 1, createdAt: -1 },
      { name: 'watch_room_messages_code_user_createdAt' }
    ),
    db.collection(WATCH_ROOM_MESSAGES_COLLECTION).createIndex(
      { createdAt: 1 },
      { expireAfterSeconds: WATCH_PARTY_TTL_SECONDS, name: 'watch_room_messages_ttl_createdAt' }
    ),
  ]);
}
