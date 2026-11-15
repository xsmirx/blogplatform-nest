import { expect } from 'vitest';
import type { HttpRequest, TestAppContext } from '../setup/init-app.js';
import {
  PATHS,
  VALID_BASIC_AUTH,
  type BasicCredentials,
} from '../setup/constants.js';
import {
  makeBlogDto,
  makeBlogPostDto,
  tick,
  type BlogInputModel,
  type BlogPostInputModel,
  type BlogViewModel,
  type PostViewModel,
} from './data.js';

export type PagingQuery = Partial<{
  sortBy: string;
  sortDirection: 'asc' | 'desc';
  pageNumber: number | string;
  pageSize: number | string;
}>;

export type BlogsQuery = PagingQuery & Partial<{ searchNameTerm: string }>;

/**
 * Обёртка над HTTP-вызовами модуля Blogs.
 * Мутирующие методы — под Basic Auth, GET — публичные
 * (GET /blogs/{id}/posts принимает опциональный Bearer для myStatus).
 */
export class BlogsTestManager {
  constructor(private readonly ctx: TestAppContext) {}

  create(
    dto: Partial<BlogInputModel> | Record<string, unknown>,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx.http().post(PATHS.blogs).send(dto);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  getAll(query: BlogsQuery = {}): HttpRequest {
    return this.ctx.http().get(PATHS.blogs).query(query);
  }

  getById(id: string): HttpRequest {
    return this.ctx.http().get(`${PATHS.blogs}/${id}`);
  }

  update(
    id: string,
    dto: Partial<BlogInputModel> | Record<string, unknown>,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx.http().put(`${PATHS.blogs}/${id}`).send(dto);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  delete(
    id: string,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx.http().delete(`${PATHS.blogs}/${id}`);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  createPost(
    blogId: string,
    dto: Partial<BlogPostInputModel> | Record<string, unknown>,
    auth: BasicCredentials | null = VALID_BASIC_AUTH,
  ): HttpRequest {
    const req = this.ctx
      .http()
      .post(`${PATHS.blogs}/${blogId}/posts`)
      .send(dto);
    return auth ? req.auth(auth.username, auth.password) : req;
  }

  getPosts(
    blogId: string,
    query: PagingQuery = {},
    token?: string,
  ): HttpRequest {
    const req = this.ctx
      .http()
      .get(`${PATHS.blogs}/${blogId}/posts`)
      .query(query);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  }

  // ---------- составные сценарии ----------

  async createAndGet(
    dto: BlogInputModel = makeBlogDto(1),
  ): Promise<BlogViewModel> {
    const response = await this.create(dto).expect(201);
    return response.body as BlogViewModel;
  }

  /** Создаёт `count` блогов blog1..blogN последовательно (createdAt возрастает). */
  async createMany(count: number, startIndex = 1): Promise<BlogViewModel[]> {
    const views: BlogViewModel[] = [];
    for (let i = startIndex; i < startIndex + count; i++) {
      views.push(await this.createAndGet(makeBlogDto(i)));
      await tick();
    }
    return views;
  }

  async createPostAndGet(
    blogId: string,
    dto: BlogPostInputModel = makeBlogPostDto(1),
  ): Promise<PostViewModel> {
    const response = await this.createPost(blogId, dto).expect(201);
    return response.body as PostViewModel;
  }

  /** Создаёт `count` постов post1..postN в блоге последовательно. */
  async createManyPosts(
    blogId: string,
    count: number,
    startIndex = 1,
  ): Promise<PostViewModel[]> {
    const views: PostViewModel[] = [];
    for (let i = startIndex; i < startIndex + count; i++) {
      views.push(await this.createPostAndGet(blogId, makeBlogPostDto(i)));
      await tick();
    }
    return views;
  }

  /** Имена блогов из GET /blogs в порядке выдачи API. */
  async namesInList(query: BlogsQuery = {}): Promise<string[]> {
    const response = await this.getAll(query).expect(200);
    const body = response.body as { items: BlogViewModel[] };
    expect(Array.isArray(body.items)).toBe(true);
    return body.items.map((b) => b.name);
  }

  /** Заголовки постов из GET /blogs/{id}/posts в порядке выдачи API. */
  async postTitlesInList(
    blogId: string,
    query: PagingQuery = {},
  ): Promise<string[]> {
    const response = await this.getPosts(blogId, query).expect(200);
    const body = response.body as { items: PostViewModel[] };
    expect(Array.isArray(body.items)).toBe(true);
    return body.items.map((p) => p.title);
  }
}
