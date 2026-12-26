import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { recordAdminAuditLog, requireAdmin } from '@/lib/adminApi';
import { readSiteSettingsFromDb, updateSiteSettings } from '@/lib/siteSettings';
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
    const noelEventEnabled = body?.noelEventEnabled;
    const tetEventEnabled = body?.tetEventEnabled;
    const registrationEnabled = body?.registrationEnabled;

    if (defaultTheme !== undefined && !isValidTheme(defaultTheme)) {
      return NextResponse.json(
        {
          success: false,
          error: `Theme không hợp lệ. Chỉ chấp nhận: ${THEME_IDS.join(', ')}`,
        },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (noelEventEnabled !== undefined && typeof noelEventEnabled !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Giá trị noelEventEnabled không hợp lệ' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (tetEventEnabled !== undefined && typeof tetEventEnabled !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Giá trị tetEventEnabled không hợp lệ' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (registrationEnabled !== undefined && typeof registrationEnabled !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Giá trị registrationEnabled không hợp lệ' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (
      defaultTheme === undefined &&
      noelEventEnabled === undefined &&
      tetEventEnabled === undefined &&
      registrationEnabled === undefined
    ) {
      return NextResponse.json(
        { success: false, error: 'Không có cấu hình nào cần cập nhật' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const data = await updateSiteSettings(
      { defaultTheme, noelEventEnabled, tetEventEnabled, registrationEnabled },
      email
    );
    const db = await getDb().catch(() => null);
    await recordAdminAuditLog(db, {
      actorEmail: email,
      action: 'admin.settings.update',
      metadata: {
        ...(defaultTheme !== undefined ? { defaultTheme } : {}),
        ...(noelEventEnabled !== undefined ? { noelEventEnabled } : {}),
        ...(tetEventEnabled !== undefined ? { tetEventEnabled } : {}),
        ...(registrationEnabled !== undefined ? { registrationEnabled } : {}),
      },
      req: request,
    });
    return NextResponse.json(
      { success: true, data },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    if (error instanceof Response) return error;
    console.error('[api/admin/settings] PATCH error:', error);
    return NextResponse.json(
      { success: false, error: 'Không thể lưu cấu hình hệ thống' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
