import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { makeBlogDto, nonExistingObjectId } from '../../helpers/data.js';
import { expectedBlogView } from '../../helpers/expected.js';

describe('GET /blogs/{id} — блог по id (публичный)', () => {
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

  describe('200', () => {
    it('возвращает BlogViewModel без авторизации', async () => {
      const dto = makeBlogDto(1);
      const created = await blogs.createAndGet(dto);

      const response = await blogs.getById(created.id).expect(200);

      expect(response.body).toEqual(expectedBlogView(dto));
      expect(response.body).toEqual(created);
    });

    it('возвращает именно запрошенный блог', async () => {
      const [, second] = await blogs.createMany(3);

      const response = await blogs.getById(second!.id).expect(200);

      expect(response.body).toEqual(second);
    });
  });

  describe('404', () => {
    it('несуществующий, но корректный по формату id', async () => {
      await blogs.getById(nonExistingObjectId()).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await blogs.getById('not-an-object-id').expect(404);
    });

    it('удалённый блог', async () => {
      const created = await blogs.createAndGet(makeBlogDto(1));
      await blogs.delete(created.id).expect(204);

      await blogs.getById(created.id).expect(404);
    });
  });
});
