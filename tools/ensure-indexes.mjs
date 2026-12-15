import getMongoClient, { ensureIndexes, getDbName } from '../src/lib/mongodb.js';

async function main() {
  const client = await getMongoClient();
  const db = client.db(getDbName());
  await ensureIndexes(db);
  console.log(`[db:indexes] Ensured all MongoDB indexes on "${getDbName()}"`);
  await client.close();
}

main().catch((err) => {
  console.error('[db:indexes] Failed:', err);
  process.exit(1);
});
