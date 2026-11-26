import http from 'node:http';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';

if (process.env.NODE_ENV === 'production') {
  console.error('dev-auth-backend is development-only and refuses to run with NODE_ENV=production.');
  process.exit(1);
}

const PORT = Number(process.env.PORT || 4100);
const TTL = Number(process.env.RESET_TTL_MS || 60 * 60_000);
const users = new Map();
const tokens = new Map();
const outbox = [];

const hashPassword = (password) => {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 64).toString('hex')}`;
};

const verifyPassword = (password, stored) => {
  const [saltHex, hashHex] = stored.split(':');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(hashHex, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

if (process.env.DEV_SEED_EMAIL && process.env.DEV_SEED_PASSWORD) {
  const seedEmail = process.env.DEV_SEED_EMAIL.toLowerCase();
  const seedId = `dev:${process.env.DEV_SEED_EMAIL}`;
  users.set(seedEmail, { id: seedId, hash: hashPassword(process.env.DEV_SEED_PASSWORD) });
}

const sha256 = (value) => createHash('sha256').update(value).digest('hex');

const isWeakPassword = (password) =>
  typeof password !== 'string' || password.length < 8 || !/\p{L}/u.test(password) || !/\p{N}/u.test(password);

const sendJson = (response, status, payload) => {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(payload ?? {}));
};

const readBody = (request) =>
  new Promise((resolve) => {
    let raw = '';

    request.on('data', (chunk) => (raw += chunk));

    request.on('end', () => {
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
  });

http
  .createServer(async (request, response) => {
    const url = request.url.split('?')[0];

    if (request.method === 'GET' && url === '/__outbox') return sendJson(response, 200, outbox);

    if (request.method === 'GET' && url === '/__users') {
      return sendJson(
        response,
        200,
        [...users].map(([email, user]) => ({ email, ...user.profile })),
      );
    }

    if (request.method !== 'POST') return sendJson(response, 404);

    const requestBody = await readBody(request);
    const email = typeof requestBody.email === 'string' ? requestBody.email.trim().toLowerCase() : '';

    if (url === '/login') {
      const user = users.get(email);
      const validLogin =
        user && typeof requestBody.password === 'string' && verifyPassword(requestBody.password, user.hash);
      return validLogin ? sendJson(response, 200, { subject: user.id }) : sendJson(response, 401);
    }

    if (url === '/register') {
      const asText = (value) => (typeof value === 'string' ? value.trim() : '');
      const internationalPhone = /^\+[1-9]\d{7,14}$/;
      const profile = {
        firstName: asText(requestBody.firstName),
        lastName: asText(requestBody.lastName),
        accountType: asText(requestBody.accountType),
        phone: asText(requestBody.phone),
        companyName: asText(requestBody.companyName),
        companyEmail: asText(requestBody.companyEmail),
        companyPhone: asText(requestBody.companyPhone),
        country: asText(requestBody.country),
        city: asText(requestBody.city),
        street: asText(requestBody.street),
        description: asText(requestBody.description),
      };

      if (!email) return sendJson(response, 422, { error: 'Email is required.' });

      if (!profile.firstName || !profile.lastName) {
        return sendJson(response, 422, { error: 'First name and last name are required.' });
      }

      if (profile.accountType !== 'buyer' && profile.accountType !== 'seller') {
        return sendJson(response, 422, { error: 'Choose whether you are buyer or seller.' });
      }

      if (!internationalPhone.test(profile.phone)) {
        return sendJson(response, 422, {
          error: 'A phone number in international format (+<country code><number>) is required.',
        });
      }

      const companyIsValid =
        profile.companyName &&
        /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.companyEmail) &&
        internationalPhone.test(profile.companyPhone) &&
        profile.country &&
        profile.city;

      if (!companyIsValid) {
        return sendJson(response, 422, {
          error: 'Company name, a valid company email, a company phone and the country/city are required.',
        });
      }

      if (isWeakPassword(requestBody.password)) {
        return sendJson(response, 422, { error: 'Password does not meet the requirements.' });
      }

      if (users.has(email)) return sendJson(response, 409);

      const id = `user:${randomBytes(6).toString('hex')}`;
      users.set(email, { id, hash: hashPassword(requestBody.password), profile });
      return sendJson(response, 201, { subject: id });
    }

    if (url === '/password-reset/request') {
      if (users.has(email) && typeof requestBody.resetUrlBase === 'string') {
        const token = randomBytes(32).toString('base64url');
        tokens.set(sha256(token), { email, exp: Date.now() + TTL });
        const link = `${requestBody.resetUrlBase}?token=${token}`;
        outbox.push({ to: email, link, at: new Date().toISOString() });
        console.log(`[dev-mail] to=${email} link=${link}`);
      }

      return sendJson(response, 202);
    }

    if (url === '/password-reset/confirm') {
      const resetRecord = typeof requestBody.token === 'string' ? tokens.get(sha256(requestBody.token)) : undefined;

      if (!resetRecord || resetRecord.exp < Date.now()) {
        if (resetRecord) tokens.delete(sha256(requestBody.token));
        return sendJson(response, 410);
      }

      if (isWeakPassword(requestBody.password)) {
        return sendJson(response, 422, { error: 'Password does not meet the requirements.' });
      }

      users.get(resetRecord.email).hash = hashPassword(requestBody.password);

      for (const [tokenKey, tokenData] of tokens) {
        if (tokenData.email === resetRecord.email) tokens.delete(tokenKey);
      }

      return sendJson(response, 200);
    }

    sendJson(response, 404);
  })
  .listen(PORT, '127.0.0.1', () => {
    console.log(`dev auth backend on 127.0.0.1:${PORT} (reset token TTL ${TTL} ms)`);
  });
