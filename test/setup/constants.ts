/**
 * Общие константы e2e-тестов.
 *
 * Базовый префикс путей отсутствует (решение по проекту): контроллеры
 * отвечают на /users, /auth/..., /testing/... . В опубликованном swagger
 * пути выглядят как /hometask_15/api/... — это префикс хостинга, в самом
 * приложении он не воспроизводится.
 */

export const PATHS = {
  users: '/users',
  blogs: '/blogs',
  posts: '/posts',
  comments: '/comments',
  testingAllData: '/testing/all-data',
  auth: {
    login: '/auth/login',
    me: '/auth/me',
    registration: '/auth/registration',
    registrationConfirmation: '/auth/registration-confirmation',
    registrationEmailResending: '/auth/registration-email-resending',
    passwordRecovery: '/auth/password-recovery',
    newPassword: '/auth/new-password',
  },
} as const;

export type BasicCredentials = {
  username: string;
  password: string;
};

/** Валидные креды для Basic Auth, берутся из .env.test.local */
export const VALID_BASIC_AUTH: BasicCredentials = {
  username: process.env.BASIC_AUTH_USERNAME ?? 'admin',
  password: process.env.BASIC_AUTH_PASSWORD ?? 'qwerty',
};

export const INVALID_BASIC_AUTH: BasicCredentials = {
  username: 'hacker',
  password: 'wrong-password',
};

/** Ограничения из swagger (h05.db.UserInputModel) */
export const USER_CONSTRAINTS = {
  login: { min: 3, max: 10, pattern: /^[a-zA-Z0-9_-]*$/ },
  password: { min: 6, max: 20 },
  email: { pattern: /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/ },
} as const;

/** Ограничения из swagger (h02.db.BlogInputModel) */
export const BLOG_CONSTRAINTS = {
  name: { max: 15 },
  description: { max: 500 },
  websiteUrl: { max: 100 },
} as const;

/** Ограничения из swagger (h02.db.PostInputModel / BlogPostInputModel) */
export const POST_CONSTRAINTS = {
  title: { max: 30 },
  shortDescription: { max: 100 },
  content: { max: 1000 },
} as const;

/** Ограничения из swagger (h06.db.CommentInputModel) */
export const COMMENT_CONSTRAINTS = {
  content: { min: 20, max: 300 },
} as const;

/** Время жизни токенов из swagger (POST /auth/login) */
export const TOKEN_TTL_SEC = {
  access: 5 * 60,
  refresh: 24 * 60 * 60,
} as const;

/** Настройки rate limiting из swagger: не более 5 запросов за 10 секунд */
export const THROTTLE = {
  limit: Number(process.env.THROTTLE_LIMIT ?? 5),
  ttlMs: Number(process.env.THROTTLE_TTL_MS ?? 10_000),
} as const;

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 20;
