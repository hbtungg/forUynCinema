import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { isAdminSession } from '@/lib/adminApi';
import AdminShell from './AdminShell';

export const metadata = {
  title: 'Hệ thống Quản trị',
};

export default async function AdminLayout({ children }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect('/login');
  }

  const allowed = await isAdminSession(session);
  if (!allowed) {
    redirect('/home');
  }

  return (
    <AdminShell user={{ name: session.user.name || '', email: session.user.email }}>
      {children}
    </AdminShell>
  );
}
