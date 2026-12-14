import { MongoClient } from 'mongodb';

let connection;
let indexesPromise;

const mongoOptions = { maxPoolSize: 10 };

export function getDbName() {
  return process.env.MONGODB_DB || 'ForUynDB';
}

export default async function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('Thiếu MONGODB_URI trong Environment Variables');

  if (process.env.NODE_ENV === 'development') {
    globalThis._mongoClientPromise ??= new MongoClient(uri, mongoOptions).connect().catch(error => {
      globalThis._mongoClientPromise = undefined;
      throw error;
    });
    return globalThis._mongoClientPromise;
  }

  connection ??= new MongoClient(uri, mongoOptions).connect().catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

export async function ensureIndexes(db) {
  const run = async () => {
    await Promise.all([
      db.collection('users').createIndex({ email: 1 }, { unique: true, name: 'users_email_unique' }),
      db.collection('users').createIndex({ isOnline: 1, lastSeenAt: -1 }, { name: 'users_online_lastSeen' }),
      db.collection('history').createIndex({ userEmail: 1, updatedAt: -1 }, { name: 'history_user_updatedAt' }),
      db.collection('history').createIndex({ userEmail: 1, 'movie.canonicalKey': 1 }, { name: 'history_user_canonicalKey' }),
      db.collection('history').createIndex({ userEmail: 1, 'movie.slug': 1 }, { name: 'history_user_slug' }),
      db.collection('history').createIndex({ updatedAt: -1 }, { name: 'history_updatedAt' }),
    ]);
  };

  if (process.env.NODE_ENV === 'development') {
    globalThis._mongoIndexesPromise ??= run().catch(error => {
      globalThis._mongoIndexesPromise = undefined;
      console.error('[mongodb] Failed to ensure indexes:', error);
      throw error;
    });
    return globalThis._mongoIndexesPromise;
  }

  indexesPromise ??= run().catch(error => {
    indexesPromise = undefined;
    console.error('[mongodb] Failed to ensure indexes:', error);
    throw error;
  });
  return indexesPromise;
}

export async function getDb() {
  const client = await getMongoClient();
  const db = client.db(getDbName());
  await ensureIndexes(db);
  return db;
}
