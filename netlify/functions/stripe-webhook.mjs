import {createHmac, timingSafeEqual} from 'node:crypto';
import {closeSales, countSold, findLinks, getStripeSettings, totalCopies} from '../stripe.mjs';

const toleranceSeconds = 300;

function isValidSignature(payload, header, secret) {
  if (!header) {
    return false;
  }

  let timestamp;
  const signatures = [];

  for (const part of header.split(',')) {
    const [name, value] = part.split('=');

    if (name === 't') {
      timestamp = Number(value);
    }

    if (name === 'v1') {
      signatures.push(value);
    }
  }

  if (!Number.isInteger(timestamp) || signatures.length === 0) {
    return false;
  }

  if (Math.floor(Date.now() / 1000) - timestamp > toleranceSeconds) {
    return false;
  }

  const expected = Buffer.from(
    createHmac('sha256', secret).update(`${timestamp}.${payload}`, 'utf8').digest('hex'),
  );

  return signatures.some((signature) => {
    const received = Buffer.from(signature ?? '');
    return received.length === expected.length && timingSafeEqual(received, expected);
  });
}

function text(body, status = 200) {
  return new Response(body, {status});
}

export default async (request) => {
  if (request.method !== 'POST') {
    return text('method not allowed', 405);
  }

  const secret = (process.env.STRIPE_WEBHOOK_SECRET ?? '').trim();
  const settings = getStripeSettings();

  if (!secret || !settings) {
    console.error('stripe webhook is not configured');
    return text('not configured', 500);
  }

  const payload = await request.text();

  if (!isValidSignature(payload, request.headers.get('stripe-signature'), secret)) {
    return text('invalid signature', 400);
  }

  try {
    const event = JSON.parse(payload);

    if (event.type !== 'checkout.session.completed') {
      return text('ignored');
    }

    const links = await findLinks(settings);

    if (!links.some((link) => link.id === event.data?.object?.payment_link)) {
      return text('ignored');
    }

    const sold = await countSold(settings.key, links);

    if (sold >= totalCopies) {
      await closeSales(settings.key, links);
    }

    return text('ok');
  } catch (error) {
    console.error(error);
    return text('error', 500);
  }
};

export const config = {
  path: '/api/stripe-webhook',
};
