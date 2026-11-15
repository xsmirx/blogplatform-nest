import { expect } from 'vitest';
import type {
  APIErrorResult,
  BlogInputModel,
  BlogPostInputModel,
  LikeStatus,
  UserInputModel,
} from './data.js';

/**
 * Ожидаемая форма h05.db.UserViewModel.
 * `additionalProperties: false` в swagger — поэтому сравниваем через
 * toEqual, чтобы лишние поля (например, passwordHash) ломали тест.
 */
export function expectedUserView(dto: Pick<UserInputModel, 'login' | 'email'>) {
  return {
    id: expect.any(String),
    login: dto.login,
    email: dto.email,
    createdAt: expect.any(String),
  };
}

export function expectedMeView(
  dto: Pick<UserInputModel, 'login' | 'email'>,
  userId?: string,
) {
  return {
    userId: userId ?? expect.any(String),
    login: dto.login,
    email: dto.email,
  };
}

/** h03.BlogViewModel. Только что созданный блог — без подписки. */
export function expectedBlogView(dto: BlogInputModel) {
  return {
    id: expect.any(String),
    name: dto.name,
    description: dto.description,
    websiteUrl: dto.websiteUrl,
    createdAt: expect.any(String),
    isMembership: false,
  };
}

/** h12.ExtendedLikesInfoViewModel без лайков. */
export function expectedEmptyExtendedLikesInfo(myStatus: LikeStatus = 'None') {
  return {
    likesCount: 0,
    dislikesCount: 0,
    myStatus,
    newestLikes: [],
  };
}

/** h12.PostViewModel только что созданного поста. */
export function expectedPostView(
  dto: BlogPostInputModel,
  blog: { id: string; name: string },
) {
  return {
    id: expect.any(String),
    title: dto.title,
    shortDescription: dto.shortDescription,
    content: dto.content,
    blogId: blog.id,
    blogName: blog.name,
    createdAt: expect.any(String),
    extendedLikesInfo: expectedEmptyExtendedLikesInfo(),
  };
}

/** h11.LikesInfoViewModel без лайков. */
export function expectedEmptyLikesInfo(myStatus: LikeStatus = 'None') {
  return {
    likesCount: 0,
    dislikesCount: 0,
    myStatus,
  };
}

/** h11.CommentViewModel только что созданного комментария. */
export function expectedCommentView(
  content: string,
  commentator: { userId: string; userLogin: string },
) {
  return {
    id: expect.any(String),
    content,
    commentatorInfo: commentator,
    createdAt: expect.any(String),
    likesInfo: expectedEmptyLikesInfo(),
  };
}

export function expectedEmptyPaginator(page = 1, pageSize = 10) {
  return {
    pagesCount: 0,
    page,
    pageSize,
    totalCount: 0,
    items: [],
  };
}

/**
 * Проверяет, что тело ответа — валидный APIErrorResult и содержит
 * ошибку ровно по указанным полям (и только по ним).
 *
 * Требование swagger для POST /users: ошибки уровня BLL (неуникальный
 * email) не смешиваются с ошибками валидации — в errors ровно один элемент.
 */
export function expectErrorsForFields(
  body: unknown,
  fields: string[],
): asserts body is APIErrorResult {
  const result = body as APIErrorResult;

  expect(result).toHaveProperty('errorsMessages');
  expect(Array.isArray(result.errorsMessages)).toBe(true);

  for (const error of result.errorsMessages) {
    expect(error).toEqual({
      message: expect.any(String),
      field: expect.any(String),
    });
    expect(error.message.length).toBeGreaterThan(0);
  }

  const actualFields = result.errorsMessages.map((e) => e.field).sort();
  expect(actualFields).toEqual([...fields].sort());
}

/** ISO-строка даты (createdAt в swagger — format: date-time). */
export function expectIsoDate(value: unknown): void {
  expect(typeof value).toBe('string');
  expect(Number.isNaN(Date.parse(value as string))).toBe(false);
  expect(new Date(value as string).toISOString()).toBe(value);
}

/** Грубая проверка, что строка похожа на JWT: три base64url-сегмента. */
export function expectJwtShape(token: unknown): void {
  expect(typeof token).toBe('string');
  expect(token as string).toMatch(
    /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/,
  );
}
