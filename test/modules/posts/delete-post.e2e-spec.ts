import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { INVALID_BASIC_AUTH } from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makePostDto,
  nonExistingObjectId,
  type BlogViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';

describe('DELETE /posts/{id} — удаление поста (Basic Auth)', () => {
  let ctx: TestAppContext;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let blog: BlogViewModel;

  beforeAll(async () => {
    ctx = await initApp();
    blogs = new BlogsTestManager(ctx);
    posts = new PostsTestManager(ctx);
  });

  afterAll(async () => {
    await closeApp(ctx);
  });

  beforeEach(async () => {
    await clearDb(ctx);
    blog = await blogs.createAndGet(makeBlogDto(1));
  });

  describe('204 — успешное удаление', () => {
    it('возвращает 204 с пустым телом', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      const response = await posts.delete(post.id).expect(204);

      expect(response.body).toEqual({});
    });

    it('пост исчезает из GET /posts, GET /posts/{id} и GET /blogs/{id}/posts', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));
      await posts.delete(post.id).expect(204);

      await posts.getById(post.id).expect(404);

      const all = await posts.getAll().expect(200);
      expect((all.body as Paginator<PostViewModel>).totalCount).toBe(0);

      const byBlog = await blogs.getPosts(blog.id).expect(200);
      expect((byBlog.body as Paginator<PostViewModel>).totalCount).toBe(0);
    });

    it('удаляет только указанный пост', async () => {
      const [, second] = await posts.createMany(blog.id, 3);

      await posts.delete(second!.id).expect(204);

      expect((await posts.titlesInList()).sort()).toEqual(['post1', 'post3']);
    });

    it('блог при этом не удаляется', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));
      await posts.delete(post.id).expect(204);

      await blogs.getById(blog.id).expect(200);
    });
  });

  describe('404', () => {
    it('несуществующий пост', async () => {
      await posts.delete(nonExistingObjectId()).expect(404);
    });

    it('повторное удаление', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      await posts.delete(post.id).expect(204);
      await posts.delete(post.id).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await posts.delete('not-an-object-id').expect(404);
    });
  });

  describe('401 — Basic Auth', () => {
    it('без заголовка Authorization', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      await posts.delete(post.id, null).expect(401);
    });

    it('с неверными credentials', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      await posts.delete(post.id, INVALID_BASIC_AUTH).expect(401);
    });

    it('401 проверяется раньше, чем существование поста', async () => {
      await posts.delete(nonExistingObjectId(), null).expect(401);
    });

    it('не удаляет пост при 401', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));
      await posts.delete(post.id, null).expect(401);

      await posts.getById(post.id).expect(200);
    });
  });
});
