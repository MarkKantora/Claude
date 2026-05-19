import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

export async function POST(req: Request) {
  // Attempt to get current user from Authorization header if provided
  // (optional: allow anonymous checkout, then link via webhook metadata)
  let supabaseUserId: string | null = null;

  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (token) {
    const supabase = createServiceClient();
    const {
      data: { user },
    } = await supabase.auth.getUser(token);
    supabaseUserId = user?.id ?? null;
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL?.replace(/\/$/, '') ?? 'http://localhost:3000';

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'thb',
            product_data: {
              name: 'Hua Hin Map – Lifetime Access',
              description:
                '50+ curated spots in Hua Hin, Thailand. Night markets, beaches, restaurants, and more.',
              images: [],
            },
            // THB is a zero-decimal currency in Stripe: 300 THB = 300 (not 30000)
            unit_amount: 300,
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${baseUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/`,
      metadata: {
        supabase_user_id: supabaseUserId ?? '',
      },
    });

    return Response.json({ url: session.url }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown Stripe error';
    console.error('[POST /api/create-checkout-session] Stripe error:', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
