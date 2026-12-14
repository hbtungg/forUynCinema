import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/adminApi';
import { apiError } from '@/lib/userApi';
import { getMovies, searchMovies } from '@/lib/movies';

export async function GET(request) {
  try {
    await requireAdmin(request);

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const search = searchParams.get('search') || '';

    let result;
    if (search.trim()) {
      result = await searchMovies(search.trim(), page);
    } else {
      result = await getMovies(page);
    }

    return NextResponse.json({
      success: true,
      movies: result?.movies || result || [],
      totalPages: result?.totalPages || 1,
      currentPage: page,
    });
  } catch (error) {
    return apiError(error);
  }
}
