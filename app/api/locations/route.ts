import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

export async function GET(req: Request) {
  // Extract Bearer token from Authorization header
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServiceClient();

  // Verify JWT and get the user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser(token);

  if (authError || !user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Check payment status in profiles table
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('payment_status')
    .eq('id', user.id)
    .single();

  if (profileError) {
    console.error('[GET /api/locations] Profile fetch error:', profileError.message);
    return Response.json({ error: 'Internal server error' }, { status: 500 });
  }

  if (!profile || profile.payment_status !== 'active') {
    return Response.json(
      { error: 'Payment required to access locations.' },
      { status: 403 },
    );
  }

  // Fetch all locations
  const { data: locations, error: locationsError } = await supabase
    .from('locations')
    .select('*')
    .order('is_premium', { ascending: false })
    .order('name', { ascending: true });

  if (locationsError) {
    console.error('[GET /api/locations] Locations fetch error:', locationsError.message);
    return Response.json({ error: 'Failed to fetch locations.' }, { status: 500 });
  }

  return Response.json(locations ?? [], { status: 200 });
}
