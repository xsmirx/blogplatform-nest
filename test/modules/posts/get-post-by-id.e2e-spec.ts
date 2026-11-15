import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makePostDto,
  nonExistingObjectId,
  type BlogViewModel,
} from '../../helpers/data.js';
import { expectedPostView } from '../../helpers/expected.js';

describe('GET /posts/{id} — пост по id (публичный)', () => {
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

  describe('200', () => {
    it('возвращает PostViewModel без авторизации', async () => {
      const dto = makePostDto(1, blog.id);
      const created = await posts.createAndGet(dto);

      const response = await posts.getById(created.id).expect(200);

      expect(response.body).toEqual(expectedPostView(dto, blog));
      expect(response.body).toEqual(created);
    });

    it('возвращает именно запрошенный пост', async () => {
      const [, second] = await posts.createMany(blog.id, 3);

      const response = await posts.getById(second!.id).expect(200);

      expect(response.body).toEqual(second);
    });
  });

  describe('404', () => {
    it('несуществующий пост', async () => {
      await posts.getById(nonExistingObjectId()).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await posts.getById('not-an-object-id').expect(404);
    });

    it('удалённый пост', async () => {
      const created = await posts.createAndGet(makePostDto(1, blog.id));
      await posts.delete(created.id).expect(204);

      await posts.getById(created.id).expect(404);
    });
  });
});
