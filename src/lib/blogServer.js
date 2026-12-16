import { ObjectId } from 'mongodb';
import { isBootstrapAdminEmail } from '@/lib/auth';
import {
  ACHIEVEMENTS,
  computeLevelInfo,
  getVietnamDateKey,
  getVietnamYesterdayKey,
} from '@/lib/gamification';
import {
  BLOG_LIMITS,
  DEFAULT_BLOG_THEME,
  normalizeBlogTheme,
  slugifyBlogUsername,
} from '@/lib/blog';

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Resolve a blog owner user document + optional existing user_blogs document
 * from a route [username] parameter (supports blog slug, display name, or ObjectId).
 */
export async function resolveBlogTarget(db, rawParam) {
  const cleaned = decodeURIComponent(String(rawParam || '')).trim().slice(0, 80);
  if (!cleaned) return null;

  const normalizedSlug = cleaned.toLowerCase();
  const userProjection = { name: 1, email: 1, role: 1, avatarUrl: 1, createdAt: 1, gamification: 1 };

  // 1. Exact blog slug lookup
  let blogDoc = await db.collection('user_blogs').findOne({ slug: normalizedSlug });
  let userDoc = null;

  if (blogDoc?.userEmail) {
    userDoc = await db.collection('users').findOne(
      { email: blogDoc.userEmail },
      { projection: userProjection }
    );
  }

  // 2. Fallback: exact display name
  if (!userDoc) {
    userDoc = await db.collection('users').findOne(
      { name: cleaned },
      { projection: userProjection }
    );
  }

  // 3. Fallback: case-insensitive display name
  if (!userDoc) {
    userDoc = await db.collection('users').findOne(
      { name: { $regex: `^${escapeRegex(cleaned)}$`, $options: 'i' } },
      { projection: userProjection }
    );
  }

  // 4. Fallback: ObjectId
  if (!userDoc && ObjectId.isValid(cleaned)) {
    userDoc = await db.collection('users').findOne(
      { _id: new ObjectId(cleaned) },
      { projection: userProjection }
    );
  }

  if (!userDoc || !userDoc.email) return null;

  const userEmail = String(userDoc.email).trim().toLowerCase();
  if (!blogDoc) {
    blogDoc = await db.collection('user_blogs').findOne({ userEmail });
  }

  return { userDoc, blogDoc, userEmail };
}

/**
 * Compute a unique URL-safe slug for a user's blog.
 */
export async function ensureUniqueBlogSlug(db, preferredRaw, userEmail) {
  const emailPrefix = String(userEmail || '').split('@')[0] || 'member';
  const base =
    slugifyBlogUsername(preferredRaw) ||
    slugifyBlogUsername(emailPrefix) ||
    'uyn-blog';
  const safeBase = base.length >= BLOG_LIMITS.slugMin ? base : `${base}-360`;

  let candidate = safeBase;
  for (let i = 0; i < 20; i += 1) {
    const existing = await db.collection('user_blogs').findOne(
      { slug: candidate },
      { projection: { userEmail: 1 } }
    );
    if (!existing || existing.userEmail === userEmail) {
      return candidate;
    }
    const suffix = `-${i + 2}`;
    candidate = `${safeBase.slice(0, BLOG_LIMITS.slugMax - suffix.length)}${suffix}`;
  }

  return `${safeBase.slice(0, 28)}-${Date.now().toString(36).slice(-5)}`;
}

/**
 * Build a sanitized public blog payload (never exposes userEmail).
 */
export function buildPublicBlogPayload(userDoc, blogDoc, viewerEmail = '') {
  const ownerEmail = String(userDoc.email || '').trim().toLowerCase();
  const displayName = userDoc.name || ownerEmail.split('@')[0] || 'Thành viên';
  const fallbackSlug =
    slugifyBlogUsername(displayName) ||
    slugifyBlogUsername(ownerEmail.split('@')[0]) ||
    userDoc._id.toString();

  const normalizedViewer = String(viewerEmail || '').trim().toLowerCase();
  const isOwner = Boolean(normalizedViewer && normalizedViewer === ownerEmail);
  const isAdmin = userDoc.role === 'admin' || isBootstrapAdminEmail(ownerEmail);
  const g = userDoc.gamification || {};
  const levelInfo = computeLevelInfo(Number(g.xp) || 0);
  const todayKey = getVietnamDateKey();
  const yesterdayKey = getVietnamYesterdayKey();
  const activeStreak =
    g.lastWatchDate === todayKey || g.lastWatchDate === yesterdayKey ? Number(g.currentStreak) || 0 : 0;

  return {
    isOwner,
    owner: {
      id: userDoc._id.toString(),
      name: displayName,
      avatarUrl: userDoc.avatarUrl || null,
      isAdmin,
      equippedTitleId: g.equippedTitleId || (isAdmin ? 'admin_sovereign' : null),
      equippedFrameId: g.equippedFrameId || null,
      equippedNameColorId: g.equippedNameColorId || null,
      levelInfo,
      stats: {
        totalWatchSeconds: Number(g.totalWatchSeconds) || 0,
        completedMoviesCount: Number(g.completedMoviesCount) || 0,
        currentStreak: activeStreak,
        longestStreak: Number(g.longestStreak) || 0,
        unlockedCount: Array.isArray(g.achievements) ? g.achievements.length : 0,
        totalAchievements: ACHIEVEMENTS.length,
      },
      joinedAt: userDoc.createdAt ? new Date(userDoc.createdAt).toISOString() : null,
    },
    blog: {
      slug: blogDoc?.slug || fallbackSlug,
      blogTitle: blogDoc?.blogTitle || `Góc nhỏ của ${displayName}`,
      blogSubtitle: blogDoc?.blogSubtitle || 'Lưu giữ vài dòng nhật ký & kỷ niệm nhỏ...',
      bio: blogDoc?.bio || '',
      motto: blogDoc?.motto || '',
      hobbies: blogDoc?.hobbies || '',
      blast: {
        text: blogDoc?.blast?.text || '',
        updatedAt: blogDoc?.blast?.updatedAt ? new Date(blogDoc.blast.updatedAt).toISOString() : null,
      },
      music: {
        title: blogDoc?.music?.title || '',
        url: blogDoc?.music?.url || '',
      },
      theme: blogDoc?.theme ? normalizeBlogTheme(blogDoc.theme) : { ...DEFAULT_BLOG_THEME },
      visitCount: Number(blogDoc?.visitCount) || 0,
    },
  };
}

export function serializeBlogEntry(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title || '',
    content: doc.content || '',
    mood: doc.mood || 'thoughtful',
    category: doc.category || 'nhat-ky',
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}
