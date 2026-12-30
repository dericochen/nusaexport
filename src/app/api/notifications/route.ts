import { NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { getChatMessagesForUser, listUserNotifications, markNotificationsRead } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  const user = auth.user;
  const [notifications, messages] = await Promise.all([
    listUserNotifications(user.id, 30),
    getChatMessagesForUser(user.id),
  ]);
  const unreadNotifications = notifications.filter((n) => !n.readAt).length;
  const unreadChatCount = messages.filter(
    (m) => m.senderId !== user.id && !m.readByRecipientAt
  ).length;
  return NextResponse.json({
    notifications,
    unreadNotifications,
    unreadChatCount,
  });
}

export async function POST() {
  const auth = await getActiveSessionUser();
  if (auth.status !== 'OK') {
    return NextResponse.json({ error: auth.error }, { status: auth.httpStatus });
  }
  await markNotificationsRead(auth.user.id);
  return NextResponse.json({ ok: true });
}
