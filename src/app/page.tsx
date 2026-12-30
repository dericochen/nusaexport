import LandingShowcase from '@/components/LandingShowcase';
import { getSessionUserId } from '@/lib/auth';
import { getUserById } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const sessionUserId = await getSessionUserId();
  const user = sessionUserId ? await getUserById(sessionUserId) : null;
  const activeUser =
    user && user.verificationStatus !== 'SUSPENDED' && (user.role === 'admin' || user.emailVerified)
      ? user
      : null;

  return <LandingShowcase isLoggedIn={Boolean(activeUser)} userRole={activeUser?.role || null} />;
}
