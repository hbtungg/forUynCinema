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
      visitCount: Number(blogDoc?.visitCount) || 0,
    },
  };
}

export const BLOG_ENTRY_LIKES_COLLECTION = 'blog_entry_likes';
export const BLOG_ENTRY_COMMENTS_COLLECTION = 'blog_entry_comments';

export function serializeBlogEntry(doc, meta = {}) {
  return {
    id: doc._id.toString(),
    title: doc.title || '',
    content: doc.content || '',
    mood: doc.mood || 'thoughtful',
    category: doc.category || 'nhat-ky',
    likeCount: Number(meta.likeCount) || 0,
    commentCount: Number(meta.commentCount) || 0,
    viewerLiked: Boolean(meta.viewerLiked),
    previewComments: Array.isArray(meta.previewComments) ? meta.previewComments : [],
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}

/**
 * Batch-fetch like counts, comment counts, viewerLiked flags, and up to 2 latest hydrated
 * preview comments per entry in a single pass (avoids N+1 requests).
 */
export async function getEntriesSocialMeta(db, entryIds = [], viewerOrOpts = '') {
  const resultMap = new Map();
  if (!Array.isArray(entryIds) || entryIds.length === 0) return resultMap;

  const objectIds = entryIds
    .map((id) => (id instanceof ObjectId ? id : ObjectId.isValid(id) ? new ObjectId(id) : null))
    .filter(Boolean);
  if (objectIds.length === 0) return resultMap;

  const opts =
    typeof viewerOrOpts === 'string'
      ? { viewerEmail: viewerOrOpts, blogOwnerEmail: '', viewerIsAdmin: false }
      : viewerOrOpts || {};
  const normalizedViewer = String(opts.viewerEmail || '').trim().toLowerCase();
  const blogOwnerEmail = String(opts.blogOwnerEmail || '').trim().toLowerCase();
  const viewerIsAdmin = Boolean(opts.viewerIsAdmin);

  const [likeCounts, commentGroups, viewerLikes] = await Promise.all([
    db
      .collection(BLOG_ENTRY_LIKES_COLLECTION)
      .aggregate([
        { $match: { entryId: { $in: objectIds } } },
        { $group: { _id: '$entryId', count: { $sum: 1 } } },
      ])
      .toArray(),
    db
      .collection(BLOG_ENTRY_COMMENTS_COLLECTION)
      .aggregate([
        { $match: { entryId: { $in: objectIds } } },
        { $sort: { createdAt: -1, _id: -1 } },
        {
          $group: {
            _id: '$entryId',
            count: { $sum: 1 },
            previewDocs: { $push: '$$ROOT' },
          },
        },
        {
          $project: {
            count: 1,
            previewDocs: { $slice: ['$previewDocs', 2] },
          },
        },
      ])
      .toArray(),
    normalizedViewer
      ? db
          .collection(BLOG_ENTRY_LIKES_COLLECTION)
          .find(
            { entryId: { $in: objectIds }, userEmail: normalizedViewer },
            { projection: { entryId: 1 } }
          )
          .toArray()
      : Promise.resolve([]),
  ]);

  const likedSet = new Set(viewerLikes.map((d) => d.entryId.toString()));
  for (const oid of objectIds) {
    const key = oid.toString();
    resultMap.set(key, {
      likeCount: 0,
      commentCount: 0,
      viewerLiked: likedSet.has(key),
      previewComments: [],
    });
  }
  for (const row of likeCounts) {
    const key = row._id.toString();
    const item = resultMap.get(key);
    if (item) item.likeCount = Number(row.count) || 0;
  }

  const allPreviewDocs = [];
  for (const row of commentGroups) {
    const key = row._id.toString();
    const item = resultMap.get(key);
    if (item) item.commentCount = Number(row.count) || 0;
    if (Array.isArray(row.previewDocs) && row.previewDocs.length > 0) {
      allPreviewDocs.push(...row.previewDocs);
    }
  }

  if (allPreviewDocs.length > 0) {
    const hydrated = await hydrateBlogComments(db, allPreviewDocs, {
      viewerEmail: normalizedViewer,
      blogOwnerEmail,
      viewerIsAdmin,
    });
    for (const comment of hydrated) {
      const item = resultMap.get(comment.entryId);
      if (item && item.previewComments.length < 2) {
        item.previewComments.push(comment);
      }
    }
  }

  return resultMap;
}

/**
 * Hydrate raw blog_entry_comments docs with live user cosmetics (avatar, frame, title, name color).
 */
export async function hydrateBlogComments(
  db,
  commentDocs = [],
  { viewerEmail = '', blogOwnerEmail = '', viewerIsAdmin = false } = {}
) {
  if (!Array.isArray(commentDocs) || commentDocs.length === 0) return [];

  const normalizedViewer = String(viewerEmail || '').trim().toLowerCase();
  const normalizedOwner = String(blogOwnerEmail || '').trim().toLowerCase();
  const emails = Array.from(
    new Set(
      commentDocs
        .map((doc) => String(doc.userEmail || '').trim().toLowerCase())
        .filter(Boolean)
    )
  );

  const userDocs = emails.length
    ? await db
        .collection('users')
        .find(
          { email: { $in: emails } },
          {
            projection: {
              name: 1,
              email: 1,
              role: 1,
              avatarUrl: 1,
              'gamification.equippedTitleId': 1,
              'gamification.equippedFrameId': 1,
              'gamification.equippedNameColorId': 1,
            },
          }
        )
        .toArray()
    : [];

  const userMap = new Map(
    userDocs.map((u) => [String(u.email || '').trim().toLowerCase(), u])
  );

  return commentDocs.map((doc) => {
    const authorEmail = String(doc.userEmail || '').trim().toLowerCase();
    const userDoc = userMap.get(authorEmail);
    const isAdmin = Boolean(userDoc?.role === 'admin' || isBootstrapAdminEmail(authorEmail));
    const g = userDoc?.gamification || {};
    const authorName =
      userDoc?.name || doc.userName || authorEmail.split('@')[0] || 'Thành viên';

    const canDelete = Boolean(
      normalizedViewer &&
        (normalizedViewer === authorEmail ||
          normalizedViewer === normalizedOwner ||
          viewerIsAdmin)
    );

    return {
      id: doc._id.toString(),
      entryId: doc.entryId ? doc.entryId.toString() : '',
      content: doc.content || '',
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
      canDelete,
      author: {
        id: userDoc?._id ? userDoc._id.toString() : doc.userId || null,
        name: authorName,
        avatarUrl: userDoc?.avatarUrl || null,
        isAdmin,
        equippedTitleId: g.equippedTitleId || (isAdmin ? 'admin_sovereign' : null),
        equippedFrameId: g.equippedFrameId || null,
        equippedNameColorId: g.equippedNameColorId || null,
      },
    };
  });
}
