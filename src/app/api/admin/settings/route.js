import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { readSiteSettingsFromDb, updateDefaultTheme } from '@/lib/siteSettings';
import { isValidTheme, THEME_IDS } from '@/lib/theme';

export const maxDuration = 10;

export async function GET(request) {
  try {
    await requireAdmin(request);
    const data = await readSiteSettingsFromDb();
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/settings] GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể tải cấu hình hệ thống' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function PATCH(request) {
  try {
    const { email } = await requireAdmin(request);
    const body = await request.json().catch(() => null);
    const defaultTheme = body?.defaultTheme;

    if (!isValidTheme(defaultTheme)) {
      return NextResponse.json(
        {
          success: false,
          error: `Theme không hợp lệ. Chỉ chấp nhận: ${THEME_IDS.join(', ')}`,
        },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const data = await updateDefaultTheme(defaultTheme, email);
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/settings] PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể lưu cấu hình giao diện mặc định' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
