import crypto from 'crypto';

function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Thiếu cấu hình CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET');
  }
  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(params, apiSecret) {
  const toSign = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(`${toSign}${apiSecret}`).digest('hex');
}

export function buildAvatarPublicId(userId) {
  const safeId = String(userId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  return `uynflix/avatars/u_${safeId}`;
}

export function buildOptimizedAvatarUrl(secureUrl) {
  if (!secureUrl || typeof secureUrl !== 'string') return '';
  // Insert Cloudinary auto-format, auto-quality, 160x160 face-centered crop transformation
  return secureUrl.replace(
    '/image/upload/',
    '/image/upload/c_fill,g_face,w_160,h_160,f_auto,q_auto:good/'
  );
}

export async function uploadUserAvatarToCloudinary({ dataUri, userId }) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = buildAvatarPublicId(userId);

  const signPayload = {
    invalidate: 'true',
    overwrite: 'true',
    public_id: publicId,
    timestamp: String(timestamp),
  };
  const signature = signCloudinaryParams(signPayload, apiSecret);

  const form = new FormData();
  form.append('file', dataUri);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('public_id', publicId);
  form.append('overwrite', 'true');
  form.append('invalidate', 'true');
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(6000),
  });

  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.secure_url) {
    throw new Error(json?.error?.message || 'Cloudinary không thể tải ảnh lên');
  }

  return {
    avatarUrl: buildOptimizedAvatarUrl(json.secure_url),
    publicId: json.public_id || publicId,
  };
}

export async function deleteUserAvatarFromCloudinary(userId) {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const publicId = buildAvatarPublicId(userId);

  const signPayload = {
    invalidate: 'true',
    public_id: publicId,
    timestamp: String(timestamp),
  };
  const signature = signCloudinaryParams(signPayload, apiSecret);

  const form = new FormData();
  form.append('public_id', publicId);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('invalidate', 'true');
  form.append('signature', signature);

  await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(6000),
  }).catch(() => {});
}
