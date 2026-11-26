import { callBackend } from './client';

export const ACCESS_COOKIE = 'bk_access';
export const REFRESH_COOKIE = 'bk_refresh';

const ACCESS_MAX_AGE = 14 * 60;
const REFRESH_MAX_AGE = 15 * 24 * 60 * 60;

const base = () => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  path: '/',
});

export function applyAccessToken(response, accessToken) {
  response.cookies.set(ACCESS_COOKIE, accessToken, { ...base(), maxAge: ACCESS_MAX_AGE });
}

export function applyTokens(response, { accessToken, refreshToken }, remember = false) {
  applyAccessToken(response, accessToken);
  if (refreshToken) {
    response.cookies.set(REFRESH_COOKIE, refreshToken, { ...base(), ...(remember ? { maxAge: REFRESH_MAX_AGE } : {}) });
  }
}

export function clearTokens(response) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
}

export async function refreshAccessToken(refreshToken) {
  const result = await callBackend('/auth/refresh-token', { headers: { Cookie: `refreshToken=${refreshToken}` } });
  const token = result?.status === 200 ? result.data.accessToken : null;
  return typeof token === 'string' && token ? token : null;
}

export async function callAuthed(request, path, options = {}) {
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;
  let token = request.cookies.get(ACCESS_COOKIE)?.value;
  let refreshed = null;
  if (!token && refresh) {
    token = await refreshAccessToken(refresh);
    refreshed = token;
  }
  if (!token) return { unauthenticated: true, result: null, refreshed: null };
  const send = (value) =>
    callBackend(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${value}` } });
  let result = await send(token);
  if (result?.status === 401 && refresh && !refreshed) {
    refreshed = await refreshAccessToken(refresh);
    if (refreshed) result = await send(refreshed);
  }
  return { unauthenticated: false, result, refreshed };
}

export function withRefreshed(response, refreshed) {
  if (refreshed) applyAccessToken(response, refreshed);
  return response;
}
