import { expect } from 'vitest';
import type { HttpRequest, TestAppContext } from '../setup/init-app.js';
import {
  PATHS,
  VALID_BASIC_AUTH,
  type BasicCredentials,
} from '../setup/constants.js';
import type { PagingQuery } from './blogs.test-manager.js';
import {
  makeCommentDto,
  makePostDto,
  tick,
  type CommentInputModel,
  type CommentViewModel,
  type LikeStatus,
  type PostInputModel,
  type PostViewModel,
} from './data.js';

function withBearer(req: HttpRequest, token?: string | null): HttpRequest {
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

/**
 * Обёртка над HTTP-вызовами модуля Posts.
 * CRUD — под Basic Auth, лайки и создание комментариев — под Bearer,
 * GET — публичные с опциональным Bearer (для myStatus).
 */
export class PostsTestManager {
  constructor(private readonly ctx: TestAppContext) {}

  create(
    dto: Partial<PostInputModel> | Record<string, unknown>,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx.http().post(PATHS.posts).send(dto);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  getAll(query: PagingQuery = {}, token?: string): HttpRequest {
    return withBearer(this.ctx.http().get(PATHS.posts).query(query), token);
  }

  getById(id: string, token?: string): HttpRequest {
    return withBearer(this.ctx.http().get(`${PATHS.posts}/${id}`), token);
  }

  update(
    id: string,
    dto: Partial<PostInputModel> | Record<string, unknown>,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx.http().put(`${PATHS.posts}/${id}`).send(dto);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  delete(
    id: string,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx.http().delete(`${PATHS.posts}/${id}`);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  likeStatus(
    postId: string,
    body: { likeStatus?: unknown } | Record<string, unknown>,
    token?: string | null,
  ): HttpRequest {
    return withBearer(
      this.ctx.http().put(`${PATHS.posts}/${postId}/like-status`).send(body),
      token,
    );
  }

  createComment(
    postId: string,
    body: Partial<CommentInputModel> | Record<string, unknown>,
    token?: string | null,
  ): HttpRequest {
    return withBearer(
      this.ctx.http().post(`${PATHS.posts}/${postId}/comments`).send(body),
      token,
    );
  }

  getComments(
    postId: string,
    query: PagingQuery = {},
    token?: string,
  ): HttpRequest {
    return withBearer(
      this.ctx.http().get(`${PATHS.posts}/${postId}/comments`).query(query),
      token,
    );
  }

  // ---------- составные сценарии ----------

  async createAndGet(dto: PostInputModel): Promise<PostViewModel> {
    const response = await this.create(dto).expect(201);
    return response.body as PostViewModel;
  }

  /** Создаёт `count` постов post1..postN в блоге последовательно. */
  async createMany(
    blogId: string,
    count: number,
    startIndex = 1,
  ): Promise<PostViewModel[]> {
    const views: PostViewModel[] = [];
    for (let i = startIndex; i < startIndex + count; i++) {
      views.push(await this.createAndGet(makePostDto(i, blogId)));
      await tick();
    }
    return views;
  }

  async like(
    postId: string,
    likeStatus: LikeStatus,
    token: string,
  ): Promise<void> {
    await this.likeStatus(postId, { likeStatus }, token).expect(204);
  }

  async getByIdAndGet(id: string, token?: string): Promise<PostViewModel> {
    const response = await this.getById(id, token).expect(200);
    return response.body as PostViewModel;
  }

  async createCommentAndGet(
    postId: string,
    token: string,
    dto: CommentInputModel = makeCommentDto(1),
  ): Promise<CommentViewModel> {
    const response = await this.createComment(postId, dto, token).expect(201);
    return response.body as CommentViewModel;
  }

  /** Создаёт `count` комментариев от одного пользователя последовательно. */
  async createManyComments(
    postId: string,
    token: string,
    count: number,
    startIndex = 1,
  ): Promise<CommentViewModel[]> {
    const views: CommentViewModel[] = [];
    for (let i = startIndex; i < startIndex + count; i++) {
      views.push(
        await this.createCommentAndGet(postId, token, makeCommentDto(i)),
      );
      await tick();
    }
    return views;
  }

  /** Заголовки постов из GET /posts в порядке выдачи API. */
  async titlesInList(query: PagingQuery = {}): Promise<string[]> {
    const response = await this.getAll(query).expect(200);
    const body = response.body as { items: PostViewModel[] };
    expect(Array.isArray(body.items)).toBe(true);
    return body.items.map((p) => p.title);
  }

  /** Тексты комментариев поста в порядке выдачи API. */
  async commentContentsInList(
    postId: string,
    query: PagingQuery = {},
  ): Promise<string[]> {
    const response = await this.getComments(postId, query).expect(200);
    const body = response.body as { items: CommentViewModel[] };
    expect(Array.isArray(body.items)).toBe(true);
    return body.items.map((c) => c.content);
  }
}
