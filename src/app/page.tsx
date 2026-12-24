import LandingShowcase from '@/components/LandingShowcase';
import { getSessionUserId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LandingPage() {
  const sessionUserId = await getSessionUserId();
  return <LandingShowcase isLoggedIn={Boolean(sessionUserId)} />;
}
