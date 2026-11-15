import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { INVALID_BASIC_AUTH } from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import {
  makeBlogDto,
  nonExistingObjectId,
  type BlogViewModel,
  type Paginator,
} from '../../helpers/data.js';

describe('DELETE /blogs/{id} — удаление блога (Basic Auth)', () => {
  let ctx: TestAppContext;
  let blogs: BlogsTestManager;

  beforeAll(async () => {
    ctx = await initApp();
    blogs = new BlogsTestManager(ctx);
  });

  afterAll(async () => {
    await closeApp(ctx);
  });

  beforeEach(async () => {
    await clearDb(ctx);
  });

  describe('204 — успешное удаление', () => {
    it('возвращает 204 с пустым телом', async () => {
      const blog = await blogs.createAndGet(makeBlogDto(1));

      const response = await blogs.delete(blog.id).expect(204);

      expect(response.body).toEqual({});
    });

    it('удалённый блог исчезает из GET /blogs и GET /blogs/{id}', async () => {
      const blog = await blogs.createAndGet(makeBlogDto(1));
      await blogs.delete(blog.id).expect(204);

      await blogs.getById(blog.id).expect(404);
      const list = await blogs.getAll().expect(200);
      expect((list.body as Paginator<BlogViewModel>).totalCount).toBe(0);
    });

    it('удаляет только указанный блог', async () => {
      const [, second] = await blogs.createMany(3);

      await blogs.delete(second!.id).expect(204);

      expect((await blogs.namesInList()).sort()).toEqual(['blog1', 'blog3']);
    });
  });

  describe('404', () => {
    it('несуществующий блог', async () => {
      await blogs.delete(nonExistingObjectId()).expect(404);
    });

    it('повторное удаление', async () => {
      const blog = await blogs.createAndGet(makeBlogDto(1));

      await blogs.delete(blog.id).expect(204);
      await blogs.delete(blog.id).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await blogs.delete('not-an-object-id').expect(404);
    });
  });

  describe('401 — Basic Auth', () => {
    it('без заголовка Authorization', async () => {
      const blog = await blogs.createAndGet(makeBlogDto(1));

      await blogs.delete(blog.id, null).expect(401);
    });

    it('с неверными credentials', async () => {
      const blog = await blogs.createAndGet(makeBlogDto(1));

      await blogs.delete(blog.id, INVALID_BASIC_AUTH).expect(401);
    });

    it('401 проверяется раньше, чем существование блога', async () => {
      await blogs.delete(nonExistingObjectId(), null).expect(401);
    });

    it('не удаляет блог при 401', async () => {
      const blog = await blogs.createAndGet(makeBlogDto(1));
      await blogs.delete(blog.id, null).expect(401);

      await blogs.getById(blog.id).expect(200);
    });
  });
});
