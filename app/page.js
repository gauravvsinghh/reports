import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ReportsHub from '@/components/ReportsHub';

export default async function HomePage() {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Fetch all clients with their reports nested
  const { data: clients, error } = await supabase
    .from('clients')
    .select('id, name, notes, created_at, reports(id, name, type, url, created_at)')
    .order('name');

  return (
    <ReportsHub
      initialClients={clients || []}
      initialError={error?.message || null}
      userEmail={user.email}
    />
  );
}
