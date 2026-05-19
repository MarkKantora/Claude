import Stripe from 'stripe'
import { createServiceClient } from '@/lib/supabase-server'

export const dynamic = 'force-dynamic'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
})

export async function POST(req: Request) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) {
    return new Response('Missing stripe-signature header', { status: 400 })
  }

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    )
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[Stripe Webhook] Signature verification failed:', message)
    return new Response(`Webhook Error: ${message}`, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session

    const supabaseUserId = session.metadata?.supabase_user_id
    const stripeCustomerId =
      typeof session.customer === 'string'
        ? session.customer
        : session.customer?.id ?? null

    if (!supabaseUserId) {
      console.error(
        '[Stripe Webhook] Missing supabase_user_id in session metadata',
        session.id
      )
      return new Response('Missing supabase_user_id in metadata', {
        status: 400,
      })
    }

    const supabase = createServiceClient()

    const { error } = await supabase
      .from('profiles')
      .update({
        payment_status: 'active',
        stripe_customer_id: stripeCustomerId,
        stripe_session_id: session.id,
        paid_at: new Date().toISOString(),
      })
      .eq('id', supabaseUserId)

    if (error) {
      console.error(
        '[Stripe Webhook] Failed to update profile:',
        error.message
      )
      return new Response(`Database Error: ${error.message}`, { status: 400 })
    }

    console.log(
      '[Stripe Webhook] Payment activated for user:',
      supabaseUserId
    )
  }

  return new Response('OK', { status: 200 })
}
