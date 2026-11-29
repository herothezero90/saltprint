import {
  closeSales,
  countSold,
  findLinks,
  getStripeSettings,
  printedCopies,
  totalCopies,
} from '../stripe.mjs';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': status === 200 ? 'public, max-age=60' : 'no-store',
    },
  });
}

export default async () => {
  const settings = getStripeSettings();

  if (!settings) {
    return json({error: 'not configured'}, 503);
  }

  try {
    const links = await findLinks(settings);
    const sold = await countSold(settings.key, links);
    const remaining = Math.max(totalCopies - sold, 0);

    if (remaining === 0 && links.some((link) => link.active)) {
      try {
        await closeSales(settings.key, links);
      } catch (error) {
        console.error(error);
      }
    }

    return json({
      total: printedCopies,
      remaining,
      soldOut: remaining === 0 || links.every((link) => !link.active),
    });
  } catch (error) {
    console.error(error);
    return json({error: 'could not load copies'}, 502);
  }
};

export const config = {
  path: '/api/copies',
};
