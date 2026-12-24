import { redirect } from 'next/navigation';
import NusaExportApp from '@/components/NusaExportApp';
import { getSessionUserId } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect('/login');
  return <NusaExportApp />;
}
