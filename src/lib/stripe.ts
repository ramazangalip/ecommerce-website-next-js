import Stripe from 'stripe';

declare global {
  // eslint-disable-next-line no-var
  var __visionDevStripe: Stripe | undefined;
}

export function getStripe(): Stripe {
  if (!globalThis.__visionDevStripe) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) {
      throw new Error('STRIPE_SECRET_KEY ortam değişkeni tanımlı değil.');
    }
    globalThis.__visionDevStripe = new Stripe(secretKey, {
      typescript: true,
    });
  }
  return globalThis.__visionDevStripe;
}
