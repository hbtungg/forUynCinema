import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { apiError, requireUserEmail } from '@/lib/userApi';
import { claimNoelDailyGift } from '@/lib/gamificationServer';

export const maxDuration = 10;

const PRIVATE_NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function POST(request) {
  try {
    const email = await requireUserEmail(request);
    const db = await getDb();
    const result = await claimNoelDailyGift(db, email);

    if (result?.error) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status || 400, headers: PRIVATE_NO_STORE }
      );
    }

    return NextResponse.json(result, { headers: PRIVATE_NO_STORE });
  } catch (error) {
    return apiError(error);
  }
}
