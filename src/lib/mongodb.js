import { MongoClient } from 'mongodb';

const mongoOptions = {
  maxPoolSize: 5,
  minPoolSize: 0,
  maxIdleTimeMS: 10000,
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
  socketTimeoutMS: 8000,
};

export function getDbName() {
  return process.env.MONGODB_DB || 'ForUynDB';
}

export default async function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('Thiếu MONGODB_URI trong Environment Variables');

  globalThis._mongoClientPromise ??= new MongoClient(uri, mongoOptions).connect().catch(error => {
    globalThis._mongoClientPromise = undefined;
    throw error;
  });
  return globalThis._mongoClientPromise;
}

export async function ensureIndexes(db) {
  const run = async () => {
    await Promise.all([
      db.collection('users').createIndex({ email: 1 }, { unique: true, name: 'users_email_unique' }),
      db.collection('users').createIndex({ name: 1 }, { name: 'users_name_idx' }),
      db.collection('users').createIndex({ isOnline: 1, lastSeenAt: -1 }, { name: 'users_online_lastSeen' }),
      db.collection('users').createIndex({ createdAt: -1 }, { name: 'users_createdAt_desc' }),
      db.collection('users').createIndex({ 'gamification.xp': -1 }, { name: 'users_gamification_xp_desc' }),
      db.collection('users').createIndex({ 'gamification.totalWatchSeconds': -1 }, { name: 'users_gamification_watch_desc' }),
      db.collection('leaderboard_buckets').createIndex({ periodKey: 1, userEmail: 1 }, { unique: true, name: 'lb_period_user_unique' }),
      db.collection('leaderboard_buckets').createIndex({ periodKey: 1, watchSeconds: -1 }, { name: 'lb_period_watch_desc' }),
      db.collection('leaderboard_buckets').createIndex({ periodKey: 1, xp: -1 }, { name: 'lb_period_xp_desc' }),
      db.collection('leaderboard_buckets').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'lb_ttl_expiresAt' }),
      db.collection('history').createIndex({ userEmail: 1, updatedAt: -1 }, { name: 'history_user_updatedAt' }),
      db.collection('history').createIndex({ userEmail: 1, 'movie.canonicalKey': 1 }, { name: 'history_user_canonicalKey' }),
      db.collection('history').createIndex({ userEmail: 1, 'movie.slug': 1 }, { name: 'history_user_slug' }),
      db.collection('history').createIndex({ updatedAt: -1 }, { name: 'history_updatedAt' }),
      db.collection('watch_rooms').createIndex({ roomCode: 1 }, { unique: true, name: 'watch_rooms_code_unique' }),
      db.collection('watch_rooms').createIndex({ hostEmail: 1, lastActiveAt: -1 }, { name: 'watch_rooms_host_lastActiveAt' }),
      db.collection('watch_rooms').createIndex({ lastActiveAt: 1 }, { expireAfterSeconds: 14400, name: 'watch_rooms_ttl_lastActiveAt' }),
      db.collection('watch_room_messages').createIndex({ roomCode: 1, createdAt: 1 }, { name: 'watch_room_messages_code_createdAt' }),
      db.collection('watch_room_messages').createIndex({ roomCode: 1, userId: 1, createdAt: -1 }, { name: 'watch_room_messages_code_user_createdAt' }),
      db.collection('watch_room_messages').createIndex({ createdAt: 1 }, { expireAfterSeconds: 14400, name: 'watch_room_messages_ttl_createdAt' }),
      db.collection('rate_limits').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'rate_limits_ttl_expiresAt' }),
      db.collection('user_notifications').createIndex({ userEmail: 1, createdAt: -1 }, { name: 'user_notifications_email_createdAt' }),
      db.collection('user_notifications').createIndex({ createdAt: 1 }, { expireAfterSeconds: 7776000, name: 'user_notifications_ttl_createdAt' }),
      db.collection('movie_comments').createIndex({ movieSlug: 1, createdAt: -1 }, { name: 'movie_comments_slug_createdAt' }),
      db.collection('movie_comments').createIndex({ userEmail: 1, createdAt: -1 }, { name: 'movie_comments_user_createdAt' }),
      db.collection('movie_reactions').createIndex({ movieSlug: 1, userEmail: 1 }, { unique: true, name: 'movie_reactions_slug_user_unique' }),
      db.collection('user_blogs').createIndex({ userEmail: 1 }, { unique: true, name: 'user_blogs_email_unique' }),
      db.collection('user_blogs').createIndex({ slug: 1 }, { unique: true, name: 'user_blogs_slug_unique' }),
      db.collection('blog_entries').createIndex({ userEmail: 1, createdAt: -1 }, { name: 'blog_entries_user_createdAt_desc' }),
      db.collection('blog_entries').createIndex({ userEmail: 1, category: 1, createdAt: -1 }, { name: 'blog_entries_user_cat_createdAt_desc' }),
      db.collection('blog_entry_likes').createIndex({ entryId: 1, userEmail: 1 }, { unique: true, name: 'blog_entry_likes_entry_user_unique' }),
      db.collection('blog_entry_likes').createIndex({ entryId: 1 }, { name: 'blog_entry_likes_entry_idx' }),
      db.collection('blog_entry_comments').createIndex({ entryId: 1, createdAt: -1 }, { name: 'blog_entry_comments_entry_createdAt_desc' }),
      db.collection('blog_entry_comments').createIndex({ userEmail: 1, createdAt: -1 }, { name: 'blog_entry_comments_user_createdAt_desc' }),
      db.collection('admin_audit_logs').createIndex({ createdAt: -1 }, { name: 'admin_audit_logs_createdAt_desc' }),
      db.collection('admin_audit_logs').createIndex({ actorEmail: 1, createdAt: -1 }, { name: 'admin_audit_logs_actor_createdAt_desc' }),
    ]);
  };

  globalThis._mongoIndexesPromise ??= run().catch(error => {
    globalThis._mongoIndexesPromise = undefined;
    console.error('[mongodb] Failed to ensure indexes:', error);
    throw error;
  });
  return globalThis._mongoIndexesPromise;
}

export async function getDb() {
  const client = await getMongoClient();
  const db = client.db(getDbName());
  if (process.env.AUTO_ENSURE_INDEXES === 'true' && !globalThis._mongoIndexesPromise) {
    void ensureIndexes(db).catch(() => {});
  }
  return db;
}
