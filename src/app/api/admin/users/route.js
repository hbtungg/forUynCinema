import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { ObjectId } from 'mongodb';
import { getDb } from '@/lib/mongodb';
import { isBootstrapAdminEmail } from '@/lib/auth';
import { recordAdminAuditLog, requireAdmin } from '@/lib/adminApi';
import { apiError } from '@/lib/userApi';
import { deleteUserAvatarFromCloudinary } from '@/lib/cloudinary';
import {
  LEADERBOARD_BUCKETS_COLLECTION,
  getVietnamMonthKey,
  getVietnamWeekKey,
} from '@/lib/gamification';

export const maxDuration = 10;

const COLLECTION_NAME = 'users';
const USER_LIST_PROJECTION = {
  _id: 1,
  name: 1,
  email: 1,
  role: 1,
  banned: 1,
  isOnline: 1,
  lastSeenAt: 1,
  createdAt: 1,
  'gamification.grantedTitleIds': 1,
  'gamification.equippedTitleId': 1,
  'gamification.grantedFrameIds': 1,
  'gamification.equippedFrameId': 1,
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_ROLES = new Set(['user', 'admin']);
const ONLINE_TTL_MS = 60 * 1000;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatUser(user, now) {
  const lastSeenMs = user.lastSeenAt ? new Date(user.lastSeenAt).getTime() : 0;
  const isOnline = Boolean(user.isOnline && lastSeenMs > 0 && now - lastSeenMs <= ONLINE_TTL_MS);
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role || 'user',
    banned: Boolean(user.banned),
    isOnline,
    lastSeenAt: user.lastSeenAt || null,
    createdAt: user.createdAt || null,
    grantedTitleIds: Array.isArray(user.gamification?.grantedTitleIds)
      ? user.gamification.grantedTitleIds
      : [],
    equippedTitleId: user.gamification?.equippedTitleId || null,
    grantedFrameIds: Array.isArray(user.gamification?.grantedFrameIds)
      ? user.gamification.grantedFrameIds
      : [],
    equippedFrameId: user.gamification?.equippedFrameId || null,
  };
}

// ── 1. API LẤY DANH SÁCH USER & TRẠNG THÁI ONLINE (GET) ──
export async function GET(request) {
  try {
    await requireAdmin(request);

    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const pageParam = searchParams.get('page');
    const now = Date.now();
    const onlineSince = new Date(now - ONLINE_TTL_MS);

    if (pageParam) {
      const page = Math.max(1, Math.min(10000, parseInt(pageParam, 10) || 1));
      const limit = Math.max(1, Math.min(50, parseInt(searchParams.get('limit') || '8', 10) || 8));
      const search = (searchParams.get('search') || '').trim().slice(0, 80);
      const filter = searchParams.get('filter') || 'all';

      const query = {};
      if (filter === 'online') {
        query.isOnline = true;
        query.lastSeenAt = { $gte: onlineSince };
      }
      if (search) {
        const regex = new RegExp(escapeRegex(search), 'i');
        query.$or = [{ name: regex }, { email: regex }];
      }

      const hasFilter = Object.keys(query).length > 0;
      const [totalUsers, filteredTotal, onlineCount, usersFromDb] = await Promise.all([
        db.collection(COLLECTION_NAME).estimatedDocumentCount(),
        hasFilter ? db.collection(COLLECTION_NAME).countDocuments(query) : Promise.resolve(null),
        db.collection(COLLECTION_NAME).countDocuments({ isOnline: true, lastSeenAt: { $gte: onlineSince } }),
        db.collection(COLLECTION_NAME)
          .find(query, { projection: USER_LIST_PROJECTION })
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .toArray(),
      ]);
      const total = hasFilter ? filteredTotal : totalUsers;

      return NextResponse.json(
        {
          users: usersFromDb.map(user => formatUser(user, now)),
          total,
          totalUsers,
          onlineCount,
          page,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
        { headers: { 'Cache-Control': 'private, no-store' } }
      );
    }

    // Chế độ tổng quan (dashboard)
    const usersFromDb = await db
      .collection(COLLECTION_NAME)
      .find({}, { projection: USER_LIST_PROJECTION })
      .sort({ createdAt: -1 })
      .limit(200)
      .toArray();

    return NextResponse.json(usersFromDb.map(user => formatUser(user, now)), {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    return apiError(error);
  }
}

// ── 2. API THÊM TÀI KHOẢN MỚI VÀO DATABASE (POST) ──
export async function POST(request) {
  try {
    const { email: adminEmail } = await requireAdmin(request);

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400 });
    }

    const rawName = body?.name;
    const rawEmail = body?.email;
    const rawPassword = body?.password;

    if (typeof rawName !== 'string' || typeof rawEmail !== 'string' || typeof rawPassword !== 'string') {
      return NextResponse.json({ error: 'Vui lòng nhập đầy đủ tên, email và mật khẩu' }, { status: 400 });
    }

    const name = rawName.trim();
    const email = rawEmail.trim().toLowerCase();
    const password = rawPassword;

    if (name.length < 1 || name.length > 80) {
      return NextResponse.json({ error: 'Tên thành viên phải từ 1 đến 80 ký tự' }, { status: 400 });
    }
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return NextResponse.json({ error: 'Địa chỉ email không hợp lệ' }, { status: 400 });
    }
    if (password.length < 6 || password.length > 128) {
      return NextResponse.json({ error: 'Mật khẩu phải từ 6 đến 128 ký tự' }, { status: 400 });
    }

    const db = await getDb();

    const existingUser = await db.collection(COLLECTION_NAME).findOne(
      { email },
      { projection: { _id: 1 } }
    );
    if (existingUser) {
      return NextResponse.json({ error: 'Email đã tồn tại trên hệ thống rạp' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const createdAt = new Date();
    const role = isBootstrapAdminEmail(email) ? 'admin' : 'user';

    const newUser = {
      name,
      email,
      password: hashedPassword,
      role,
      isOnline: false,
      lastSeenAt: null,
      wentOfflineAt: null,
      createdAt,
    };

    const result = await db.collection(COLLECTION_NAME).insertOne(newUser);
    await recordAdminAuditLog(db, {
      actorEmail: adminEmail,
      action: 'admin.user.create',
      targetId: result.insertedId.toString(),
      targetEmail: email,
      metadata: { role },
      req: request,
    });

    return NextResponse.json({
      id: result.insertedId.toString(),
      name,
      email,
      role,
      isOnline: false,
      lastSeenAt: null,
      createdAt,
    }, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json({ error: 'Email đã tồn tại trên hệ thống rạp' }, { status: 409 });
    }
    return apiError(error);
  }
}

// ── 3. API CẬP NHẬT THÔNG TIN TÀI KHOẢN (PATCH) ──
export async function PATCH(request) {
  try {
    const { email: adminEmail, isBootstrapAdmin } = await requireAdmin(request);

    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Dữ liệu gửi lên không hợp lệ' }, { status: 400 });
    }

    const { id, name, role, banned } = body || {};
    if (typeof id !== 'string' || !ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'User ID không hợp lệ' }, { status: 400 });
    }

    const updateDoc = {};
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 1 || name.trim().length > 80) {
        return NextResponse.json({ error: 'Tên thành viên phải từ 1 đến 80 ký tự' }, { status: 400 });
      }
      updateDoc.name = name.trim();
    }

    if (role !== undefined) {
      if (typeof role !== 'string' || !ALLOWED_ROLES.has(role)) {
        return NextResponse.json({ error: 'Vai trò không hợp lệ' }, { status: 400 });
      }
      updateDoc.role = role;
    }

    if (banned !== undefined) {
      if (typeof banned !== 'boolean') {
        return NextResponse.json({ error: 'Trạng thái khóa tài khoản không hợp lệ' }, { status: 400 });
      }
      updateDoc.banned = banned;
    }

    if (Object.keys(updateDoc).length === 0) {
      return NextResponse.json({ error: 'Không có thông tin cần cập nhật' }, { status: 400 });
    }

    const db = await getDb();
    const objectId = new ObjectId(id);

    const userToUpdate = await db.collection(COLLECTION_NAME).findOne(
      { _id: objectId },
      { projection: { email: 1, role: 1, banned: 1 } }
    );
    if (!userToUpdate) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng này' }, { status: 404 });
    }

    // Không cho phép hạ quyền hoặc khóa tài khoản admin sáng lập chính hoặc tự khóa/hạ quyền chính mình
    const isSelf = userToUpdate.email?.trim().toLowerCase() === adminEmail;
    if ((isBootstrapAdminEmail(userToUpdate.email) || isSelf) && ((updateDoc.role && updateDoc.role !== 'admin') || updateDoc.banned === true)) {
      return NextResponse.json({ error: 'Không thể thay đổi vai trò hoặc khóa tài khoản Admin này' }, { status: 403 });
    }

    // Chỉ Bootstrap Admin mới được cấp/thu hồi vai trò admin hoặc khóa tài khoản admin khác
    const isRoleChange = updateDoc.role !== undefined && updateDoc.role !== (userToUpdate.role || 'user');
    const isBanningAdmin = userToUpdate.role === 'admin' && updateDoc.banned === true;
    if ((isRoleChange || isBanningAdmin) && !isBootstrapAdmin) {
      return NextResponse.json(
        { error: 'Chỉ Admin sáng lập mới có quyền thay đổi vai trò hoặc khóa tài khoản Admin' },
        { status: 403 }
      );
    }

    const now = new Date();
    const periods = [getVietnamWeekKey(now), getVietnamMonthKey(now)];
    await Promise.all([
      db.collection(COLLECTION_NAME).updateOne(
        { _id: objectId },
        { $set: updateDoc }
      ),
      updateDoc.name && userToUpdate.email
        ? db.collection(LEADERBOARD_BUCKETS_COLLECTION).updateMany(
            { userEmail: userToUpdate.email.trim().toLowerCase(), periodKey: { $in: periods } },
            { $set: { userName: updateDoc.name } }
          )
        : Promise.resolve(),
    ]);
    if (updateDoc.name) {
      globalThis._uynLeaderboardCache?.clear?.();
    }

    await recordAdminAuditLog(db, {
      actorEmail: adminEmail,
      action: 'admin.user.update',
      targetId: id,
      targetEmail: userToUpdate.email || null,
      metadata: {
        previousRole: userToUpdate.role || 'user',
        previousBanned: Boolean(userToUpdate.banned),
        changes: updateDoc,
      },
      req: request,
    });

    return NextResponse.json({ success: true, message: 'Đã cập nhật thông tin tài khoản thành công' });
  } catch (error) {
    return apiError(error);
  }
}

// ── 4. API XÓA TÀI KHOẢN KHỎI DATABASE (DELETE) ──
export async function DELETE(request) {
  try {
    const { email: adminEmail } = await requireAdmin(request);

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('id');

    if (!userId || !ObjectId.isValid(userId)) {
      return NextResponse.json({ error: 'User ID không hợp lệ' }, { status: 400 });
    }

    const db = await getDb();
    const objectId = new ObjectId(userId);

    const userToDelete = await db.collection(COLLECTION_NAME).findOne(
      { _id: objectId },
      { projection: { email: 1, role: 1 } }
    );
    if (!userToDelete) {
      return NextResponse.json({ error: 'Không tìm thấy người dùng này' }, { status: 404 });
    }

    // Ngăn chặn xóa tài khoản admin (phải hạ quyền trước), admin sáng lập hoặc tự xóa chính mình
    if (
      userToDelete.role === 'admin' ||
      isBootstrapAdminEmail(userToDelete.email) ||
      userToDelete.email?.trim().toLowerCase() === adminEmail
    ) {
      return NextResponse.json({ error: 'Cannot delete admin account' }, { status: 403 });
    }

    const targetEmail = userToDelete.email ? userToDelete.email.trim().toLowerCase() : '';
    await Promise.all([
      db.collection(COLLECTION_NAME).deleteOne({ _id: objectId }),
      targetEmail
        ? db.collection('history').deleteMany({ userEmail: targetEmail })
        : Promise.resolve(),
      targetEmail
        ? db.collection(LEADERBOARD_BUCKETS_COLLECTION).deleteMany({ userEmail: targetEmail })
        : Promise.resolve(),
      targetEmail
        ? db.collection('user_notifications').deleteMany({ userEmail: targetEmail })
        : Promise.resolve(),
      deleteUserAvatarFromCloudinary(userId).catch(() => {}),
    ]);
    globalThis._uynLeaderboardCache?.clear?.();

    await recordAdminAuditLog(db, {
      actorEmail: adminEmail,
      action: 'admin.user.delete',
      targetId: userId,
      targetEmail: targetEmail || null,
      req: request,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return apiError(error);
  }
}
