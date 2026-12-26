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
      noelEventEnabled: true,
      tetEventEnabled: false,
      registrationEnabled: true,
      updatedAt: null,
      updatedBy: null,
    };
  }

  try {
    const db = await getDb();
    const doc = await db.collection(SITE_SETTINGS_COLLECTION).findOne(
      { _id: SITE_SETTINGS_DOC_ID },
      {
        projection: {
          defaultTheme: 1,
          noelEventEnabled: 1,
          tetEventEnabled: 1,
          registrationEnabled: 1,
          updatedAt: 1,
          updatedBy: 1,
        },
      }
    );

    return {
      defaultTheme: resolveTheme(doc?.defaultTheme, DEFAULT_THEME),
      noelEventEnabled: doc?.noelEventEnabled !== undefined ? Boolean(doc.noelEventEnabled) : true,
      tetEventEnabled: doc?.tetEventEnabled !== undefined ? Boolean(doc.tetEventEnabled) : false,
      registrationEnabled: doc?.registrationEnabled !== undefined ? Boolean(doc.registrationEnabled) : true,
      updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
      updatedBy: doc?.updatedBy || null,
    };
  } catch (error) {
    console.error('[siteSettings] Failed to read site settings:', error);
    return {
      defaultTheme: DEFAULT_THEME,
      noelEventEnabled: false,
      tetEventEnabled: false,
      registrationEnabled: false,
      updatedAt: null,
      updatedBy: null,
    };
  }
}

const getCachedSiteSettings = unstable_cache(
  readSiteSettingsFromDb,
  ['uynflix-site-settings-v2'],
  {
    revalidate: 86400,
    tags: [SITE_SETTINGS_CACHE_TAG],
  }
);

export async function getSiteSettings() {
  const settings = await getCachedSiteSettings();
  return {
    ...settings,
    defaultTheme: resolveTheme(settings?.defaultTheme, DEFAULT_THEME),
  };
}

export async function getDefaultTheme() {
  const settings = await getCachedSiteSettings();
  return resolveTheme(settings?.defaultTheme, DEFAULT_THEME);
}

export async function updateSiteSettings(
  { defaultTheme, noelEventEnabled, tetEventEnabled, registrationEnabled } = {},
  updatedBy = null
) {
  const setFields = {
    updatedAt: new Date(),
    updatedBy: updatedBy || null,
  };

  if (defaultTheme !== undefined) {
    if (!isValidTheme(defaultTheme)) {
      throw new Error('Theme không hợp lệ');
    }
    setFields.defaultTheme = defaultTheme;
  }

  if (typeof noelEventEnabled === 'boolean') {
    setFields.noelEventEnabled = noelEventEnabled;
  }

  if (typeof tetEventEnabled === 'boolean') {
    setFields.tetEventEnabled = tetEventEnabled;
  }

  if (typeof registrationEnabled === 'boolean') {
    setFields.registrationEnabled = registrationEnabled;
  }

  const db = await getDb();
  await db.collection(SITE_SETTINGS_COLLECTION).updateOne(
    { _id: SITE_SETTINGS_DOC_ID },
    { $set: setFields },
    { upsert: true }
  );

  try {
    revalidateTag(SITE_SETTINGS_CACHE_TAG, { expire: 0 });
  } catch {
    revalidateTag(SITE_SETTINGS_CACHE_TAG);
  }

  return readSiteSettingsFromDb();
}

export async function updateDefaultTheme(nextTheme, updatedBy = null) {
  return updateSiteSettings({ defaultTheme: nextTheme }, updatedBy);
}
