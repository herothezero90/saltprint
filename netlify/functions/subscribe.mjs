const mailerLiteApi = 'https://connect.mailerlite.com/api/subscribers';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
    },
  });
}

async function readFields(request) {
  const type = request.headers.get('content-type') ?? '';

  if (type.includes('application/json')) {
    const body = await request.json();
    return {email: body?.email, website: body?.website};
  }

  const form = await request.formData();
  return {email: form.get('email'), website: form.get('website')};
}

export default async (request) => {
  if (request.method !== 'POST') {
    return json({error: 'method not allowed'}, 405);
  }

  const token = (process.env.MAILERLITE_API_TOKEN ?? '').trim();

  if (!token) {
    console.error('mailerlite is not configured');
    return json({error: 'not configured'}, 503);
  }

  let fields;

  try {
    fields = await readFields(request);
  } catch {
    return json({error: 'invalid request'}, 400);
  }

  if (String(fields.website ?? '').trim()) {
    return json({ok: true});
  }

  const email = String(fields.email ?? '').trim().toLowerCase();

  if (email.length > 254 || !emailPattern.test(email)) {
    return json({error: 'invalid email'}, 400);
  }

  try {
    const response = await fetch(mailerLiteApi, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({email}),
    });

    if (response.ok) {
      return json({ok: true});
    }

    console.error(`mailerlite returned status ${response.status}`);
    return json({error: 'could not subscribe'}, 502);
  } catch (error) {
    console.error(error);
    return json({error: 'could not subscribe'}, 502);
  }
};

export const config = {
  path: '/api/subscribe',
};
