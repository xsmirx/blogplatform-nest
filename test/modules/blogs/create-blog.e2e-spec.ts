import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import {
  BLOG_CONSTRAINTS,
  INVALID_BASIC_AUTH,
  PATHS,
} from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import {
  makeBlogDto,
  repeat,
  type BlogViewModel,
  type Paginator,
} from '../../helpers/data.js';
import {
  expectErrorsForFields,
  expectedBlogView,
  expectIsoDate,
} from '../../helpers/expected.js';

/** Валидный по паттерну URL ровно заданной длины. */
function urlOfLength(length: number): string {
  const prefix = 'https://';
  const suffix = '.com';
  return prefix + repeat('a', length - prefix.length - suffix.length) + suffix;
}

describe('POST /blogs — создание блога (Basic Auth)', () => {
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

  describe('201 — успешное создание', () => {
    it('возвращает созданный блог в формате BlogViewModel', async () => {
      const dto = makeBlogDto(1);

      const response = await blogs.create(dto).expect(201);

      expect(response.body).toEqual(expectedBlogView(dto));
    });

    it('не содержит лишних полей', async () => {
      const response = await blogs.create(makeBlogDto(1)).expect(201);

      expect(Object.keys(response.body as object).sort()).toEqual([
        'createdAt',
        'description',
        'id',
        'isMembership',
        'name',
        'websiteUrl',
      ]);
    });

    it('createdAt — валидная ISO-строка', async () => {
      const response = await blogs.create(makeBlogDto(1)).expect(201);

      expectIsoDate((response.body as BlogViewModel).createdAt);
    });

    it('isMembership по умолчанию false', async () => {
      const response = await blogs.create(makeBlogDto(1)).expect(201);

      expect((response.body as BlogViewModel).isMembership).toBe(false);
    });

    it('созданный блог доступен через GET /blogs/{id}', async () => {
      const created = await blogs.createAndGet(makeBlogDto(1));

      const response = await blogs.getById(created.id).expect(200);

      expect(response.body).toEqual(created);
    });

    it('созданный блог появляется в GET /blogs', async () => {
      const created = await blogs.createAndGet(makeBlogDto(1));

      const response = await blogs.getAll().expect(200);
      const body = response.body as Paginator<BlogViewModel>;

      expect(body.totalCount).toBe(1);
      expect(body.items[0]).toEqual(created);
    });

    it('принимает граничные значения длины полей', async () => {
      const dto = {
        name: repeat('n', BLOG_CONSTRAINTS.name.max),
        description: repeat('d', BLOG_CONSTRAINTS.description.max),
        websiteUrl: urlOfLength(BLOG_CONSTRAINTS.websiteUrl.max),
      };

      const response = await blogs.create(dto).expect(201);

      expect(response.body).toEqual(expectedBlogView(dto));
    });

    it.each([
      ['с путём', 'https://example.com/some/path'],
      ['со слэшем в конце', 'https://example.com/'],
      ['с поддоменами', 'https://a.b.example.com'],
      ['с _ и - в домене', 'https://my_site-1.example.com'],
    ])('websiteUrl %s', async (_name, websiteUrl) => {
      await blogs.create(makeBlogDto(1, { websiteUrl })).expect(201);
    });

    it('у двух блогов разные id', async () => {
      const first = await blogs.createAndGet(makeBlogDto(1));
      const second = await blogs.createAndGet(makeBlogDto(2));

      expect(first.id).not.toBe(second.id);
    });
  });

  describe('401 — Basic Auth', () => {
    it('без заголовка Authorization', async () => {
      await blogs.create(makeBlogDto(1), null).expect(401);
    });

    it('с неверными credentials', async () => {
      await blogs.create(makeBlogDto(1), INVALID_BASIC_AUTH).expect(401);
    });

    it('с Bearer-токеном вместо Basic', async () => {
      await ctx
        .http()
        .post(PATHS.blogs)
        .set('Authorization', 'Bearer some.jwt.token')
        .send(makeBlogDto(1))
        .expect(401);
    });

    it('401 проверяется раньше валидации тела', async () => {
      await blogs.create({}, null).expect(401);
    });

    it('не создаёт блог при 401', async () => {
      await blogs.create(makeBlogDto(1), null).expect(401);

      const list = await blogs.getAll().expect(200);
      expect((list.body as Paginator<BlogViewModel>).totalCount).toBe(0);
    });
  });

  describe('400 — валидация name', () => {
    it.each([
      ['длиннее 15 символов', repeat('n', BLOG_CONSTRAINTS.name.max + 1)],
      ['пустая строка', ''],
      ['только пробелы', '   '],
    ])('%s', async (_name, name) => {
      const response = await blogs.create(makeBlogDto(1, { name })).expect(400);

      expectErrorsForFields(response.body, ['name']);
    });

    it('поле отсутствует', async () => {
      const { description, websiteUrl } = makeBlogDto(1);

      const response = await blogs
        .create({ description, websiteUrl })
        .expect(400);

      expectErrorsForFields(response.body, ['name']);
    });

    it('не строка (число)', async () => {
      const response = await blogs
        .create({ ...makeBlogDto(1), name: 123 })
        .expect(400);

      expectErrorsForFields(response.body, ['name']);
    });
  });

  describe('400 — валидация description', () => {
    it.each([
      [
        'длиннее 500 символов',
        repeat('d', BLOG_CONSTRAINTS.description.max + 1),
      ],
      ['пустая строка', ''],
      ['только пробелы', '   '],
    ])('%s', async (_name, description) => {
      const response = await blogs
        .create(makeBlogDto(1, { description }))
        .expect(400);

      expectErrorsForFields(response.body, ['description']);
    });

    it('поле отсутствует', async () => {
      const { name, websiteUrl } = makeBlogDto(1);

      const response = await blogs.create({ name, websiteUrl }).expect(400);

      expectErrorsForFields(response.body, ['description']);
    });
  });

  describe('400 — валидация websiteUrl', () => {
    it.each([
      ['http вместо https', 'http://example.com'],
      ['без протокола', 'example.com'],
      ['не URL', 'not-a-url'],
      ['без домена верхнего уровня', 'https://example'],
      ['с пробелом', 'https://exa mple.com'],
      ['пустая строка', ''],
      [
        'длиннее 100 символов',
        urlOfLength(BLOG_CONSTRAINTS.websiteUrl.max + 1),
      ],
    ])('%s', async (_name, websiteUrl) => {
      const response = await blogs
        .create(makeBlogDto(1, { websiteUrl }))
        .expect(400);

      expectErrorsForFields(response.body, ['websiteUrl']);
    });

    it('поле отсутствует', async () => {
      const { name, description } = makeBlogDto(1);

      const response = await blogs.create({ name, description }).expect(400);

      expectErrorsForFields(response.body, ['websiteUrl']);
    });
  });

  describe('400 — несколько невалидных полей сразу', () => {
    it('возвращает ошибки по всем полям', async () => {
      const response = await blogs
        .create({ name: '', description: '', websiteUrl: 'bad' })
        .expect(400);

      expectErrorsForFields(response.body, [
        'name',
        'description',
        'websiteUrl',
      ]);
    });

    it('пустое тело запроса', async () => {
      const response = await blogs.create({}).expect(400);

      expectErrorsForFields(response.body, [
        'name',
        'description',
        'websiteUrl',
      ]);
    });

    it('не создаёт блог при 400', async () => {
      await blogs.create({}).expect(400);

      const list = await blogs.getAll().expect(200);
      expect((list.body as Paginator<BlogViewModel>).totalCount).toBe(0);
    });
  });
});
