const stripeApi = 'https://api.stripe.com/v1';

export const printedCopies = 40;
export const totalCopies = 40;

function normalizeUrl(url) {
  return (url ?? '').trim().replace(/\/+$/, '');
}

export function getStripeSettings() {
  const key = (process.env.STRIPE_RESTRICTED_KEY ?? '').trim();
  const linkUrls = [
    process.env.PUBLIC_STRIPE_LINK_CROATIA,
    process.env.PUBLIC_STRIPE_LINK_INTERNATIONAL,
  ].map(normalizeUrl);

  if (!key || linkUrls.some((url) => !url)) {
    return null;
  }

  return {key, linkUrls};
}

async function stripeRequest(key, method, path, params = {}) {
  const query = new URLSearchParams(params).toString();
  const isGet = method === 'GET';
  const url = isGet && query ? `${stripeApi}${path}?${query}` : `${stripeApi}${path}`;

  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(isGet ? {} : {'content-type': 'application/x-www-form-urlencoded'}),
    },
    body: isGet ? undefined : query,
  });

  if (!response.ok) {
    throw new Error(`stripe ${method} ${path} failed with status ${response.status}`);
  }

  return response.json();
}

async function listAll(key, path, params = {}) {
  const items = [];
  let startingAfter;

  do {
    const page = await stripeRequest(key, 'GET', path, {
      ...params,
      limit: '100',
      ...(startingAfter ? {starting_after: startingAfter} : {}),
    });

    items.push(...page.data);
    startingAfter = page.has_more ? page.data.at(-1).id : undefined;
  } while (startingAfter);

  return items;
}

export async function findLinks({key, linkUrls}) {
  const allLinks = await listAll(key, '/payment_links');

  return linkUrls.map((url) => {
    const link = allLinks.find((item) => normalizeUrl(item.url) === url);

    if (!link) {
      throw new Error(`payment link not found: ${url}`);
    }

    return link;
  });
}

function getIgnoredSessions() {
  const ids = (process.env.STRIPE_IGNORED_SESSIONS ?? '').split(/[\s,]+/);
  return new Set(ids.filter(Boolean));
}

export async function countSold(key, links) {
  const ignored = getIgnoredSessions();
  let sold = 0;

  for (const link of links) {
    const sessions = await listAll(key, '/checkout/sessions', {
      payment_link: link.id,
      status: 'complete',
    });
    sold += sessions.filter(
      (session) => !ignored.has(session.id) && !ignored.has(session.payment_intent),
    ).length;
  }

  return sold;
}

export async function closeSales(key, links) {
  for (const link of links) {
    if (link.active) {
      await stripeRequest(key, 'POST', `/payment_links/${link.id}`, {active: 'false'});
    }
  }

  for (const link of links) {
    const openSessions = await listAll(key, '/checkout/sessions', {
      payment_link: link.id,
      status: 'open',
    });

    for (const session of openSessions) {
      await stripeRequest(key, 'POST', `/checkout/sessions/${session.id}/expire`);
    }
  }
}
