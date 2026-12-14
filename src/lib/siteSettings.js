import { revalidateTag, unstable_cache } from 'next/cache';
import { getDb } from '@/lib/mongodb';
import { DEFAULT_THEME, isValidTheme, resolveTheme } from '@/lib/theme';

export const SITE_SETTINGS_COLLECTION = 'site_settings';
export const SITE_SETTINGS_DOC_ID = 'global';
export const SITE_SETTINGS_CACHE_TAG = 'site-settings';

export async function readSiteSettingsFromDb() {
  if (!process.env.MONGODB_URI) {
    return {
      defaultTheme: DEFAULT_THEME,
      updatedAt: null,
      updatedBy: null,
    };
  }

  try {
    const db = await getDb();
    const doc = await db.collection(SITE_SETTINGS_COLLECTION).findOne(
      { _id: SITE_SETTINGS_DOC_ID },
      { projection: { defaultTheme: 1, updatedAt: 1, updatedBy: 1 } }
    );

    return {
      defaultTheme: resolveTheme(doc?.defaultTheme, DEFAULT_THEME),
      updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
      updatedBy: doc?.updatedBy || null,
    };
  } catch (error) {
    console.error('[siteSettings] Failed to read site settings:', error);
    return {
      defaultTheme: DEFAULT_THEME,
      updatedAt: null,
      updatedBy: null,
    };
  }
}

const getCachedSiteSettings = unstable_cache(
  readSiteSettingsFromDb,
  ['uynflix-site-settings-v1'],
  {
    revalidate: 300,
    tags: [SITE_SETTINGS_CACHE_TAG],
  }
);

export async function getSiteSettings() {
  return getCachedSiteSettings();
}

export async function getDefaultTheme() {
  const settings = await getCachedSiteSettings();
  return resolveTheme(settings?.defaultTheme, DEFAULT_THEME);
}

export async function updateDefaultTheme(nextTheme, updatedBy = null) {
  if (!isValidTheme(nextTheme)) {
    throw new Error('Theme không hợp lệ');
  }

  const db = await getDb();
  const now = new Date();
  await db.collection(SITE_SETTINGS_COLLECTION).updateOne(
    { _id: SITE_SETTINGS_DOC_ID },
    {
      $set: {
        defaultTheme: nextTheme,
        updatedAt: now,
        updatedBy: updatedBy || null,
      },
    },
    { upsert: true }
  );

  try {
    revalidateTag(SITE_SETTINGS_CACHE_TAG, { expire: 0 });
  } catch {
    revalidateTag(SITE_SETTINGS_CACHE_TAG);
  }

  return {
    defaultTheme: nextTheme,
    updatedAt: now.toISOString(),
    updatedBy: updatedBy || null,
  };
}
