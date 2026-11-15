import type { Response } from 'supertest';

export type ParsedCookie = {
  name: string;
  value: string;
  /** Атрибуты в нижнем регистре: httponly, secure, path, max-age, expires... */
  attributes: Record<string, string | true>;
};

/** Все Set-Cookie из ответа в разобранном виде. */
export function parseSetCookies(response: Response): ParsedCookie[] {
  const raw = response.headers['set-cookie'] as unknown;
  const list: string[] = Array.isArray(raw)
    ? (raw as string[])
    : typeof raw === 'string'
      ? [raw]
      : [];

  return list.map((header) => {
    const [pair = '', ...attrs] = header.split(';').map((s) => s.trim());
    const eq = pair.indexOf('=');
    const attributes: Record<string, string | true> = {};

    for (const attr of attrs) {
      const i = attr.indexOf('=');
      if (i === -1) attributes[attr.toLowerCase()] = true;
      else attributes[attr.slice(0, i).toLowerCase()] = attr.slice(i + 1);
    }

    return {
      name: pair.slice(0, eq),
      value: decodeURIComponent(pair.slice(eq + 1)),
      attributes,
    };
  });
}

/** Cookie с указанным именем или undefined. */
export function findCookie(
  response: Response,
  name: string,
): ParsedCookie | undefined {
  return parseSetCookies(response).find((c) => c.name === name);
}

/**
 * Payload JWT без проверки подписи. Тестам не нужен секрет — проверяем
 * только содержимое (iat/exp), как это сделал бы клиент.
 */
export function decodeJwtPayload<T = Record<string, unknown>>(
  token: string,
): T {
  const [, payload = ''] = token.split('.');
  return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as T;
}
