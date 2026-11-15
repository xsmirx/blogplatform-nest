import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { BLOG_CONSTRAINTS, INVALID_BASIC_AUTH } from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import {
  makeBlogDto,
  nonExistingObjectId,
  repeat,
  type BlogViewModel,
} from '../../helpers/data.js';
import { expectErrorsForFields } from '../../helpers/expected.js';

describe('PUT /blogs/{id} — обновление блога (Basic Auth)', () => {
  let ctx: TestAppContext;
  let blogs: BlogsTestManager;
  let blog: BlogViewModel;

  const updateDto = {
    name: 'updated',
    description: 'updated description',
    websiteUrl: 'https://updated.example.com',
  };

  beforeAll(async () => {
    ctx = await initApp();
    blogs = new BlogsTestManager(ctx);
  });

  afterAll(async () => {
    await closeApp(ctx);
  });

  beforeEach(async () => {
    await clearDb(ctx);
    blog = await blogs.createAndGet(makeBlogDto(1));
  });

  describe('204 — успешное обновление', () => {
    it('возвращает 204 с пустым телом', async () => {
      const response = await blogs.update(blog.id, updateDto).expect(204);

      expect(response.body).toEqual({});
    });

    it('изменения видны в GET /blogs/{id}', async () => {
      await blogs.update(blog.id, updateDto).expect(204);

      const response = await blogs.getById(blog.id).expect(200);

      expect(response.body).toEqual({ ...blog, ...updateDto });
    });

    it('не меняет id, createdAt и isMembership', async () => {
      await blogs.update(blog.id, updateDto).expect(204);

      const updated = (await blogs.getById(blog.id).expect(200))
        .body as BlogViewModel;

      expect(updated.id).toBe(blog.id);
      expect(updated.createdAt).toBe(blog.createdAt);
      expect(updated.isMembership).toBe(blog.isMembership);
    });

    it('не затрагивает другие блоги', async () => {
      const other = await blogs.createAndGet(makeBlogDto(2));

      await blogs.update(blog.id, updateDto).expect(204);

      await blogs
        .getById(other.id)
        .expect(200)
        .expect((res) => expect(res.body).toEqual(other));
    });
  });

  describe('401 — Basic Auth', () => {
    it('без заголовка Authorization', async () => {
      await blogs.update(blog.id, updateDto, null).expect(401);
    });

    it('с неверными credentials', async () => {
      await blogs.update(blog.id, updateDto, INVALID_BASIC_AUTH).expect(401);
    });

    it('не изменяет блог при 401', async () => {
      await blogs.update(blog.id, updateDto, null).expect(401);

      await blogs
        .getById(blog.id)
        .expect(200)
        .expect((res) => expect(res.body).toEqual(blog));
    });
  });

  describe('404', () => {
    it('несуществующий блог', async () => {
      await blogs.update(nonExistingObjectId(), updateDto).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await blogs.update('not-an-object-id', updateDto).expect(404);
    });
  });

  describe('400 — валидация (те же правила, что при создании)', () => {
    it.each([
      [
        'name',
        { ...updateDto, name: repeat('n', BLOG_CONSTRAINTS.name.max + 1) },
      ],
      ['name', { ...updateDto, name: '   ' }],
      [
        'description',
        {
          ...updateDto,
          description: repeat('d', BLOG_CONSTRAINTS.description.max + 1),
        },
      ],
      ['websiteUrl', { ...updateDto, websiteUrl: 'http://example.com' }],
    ])('невалидное поле %s', async (field, dto) => {
      const response = await blogs.update(blog.id, dto).expect(400);

      expectErrorsForFields(response.body, [field]);
    });

    it('пустое тело — ошибки по всем полям', async () => {
      const response = await blogs.update(blog.id, {}).expect(400);

      expectErrorsForFields(response.body, [
        'name',
        'description',
        'websiteUrl',
      ]);
    });

    it('не изменяет блог при 400', async () => {
      await blogs.update(blog.id, { ...updateDto, name: '' }).expect(400);

      await blogs
        .getById(blog.id)
        .expect(200)
        .expect((res) => expect(res.body).toEqual(blog));
    });
  });
});
