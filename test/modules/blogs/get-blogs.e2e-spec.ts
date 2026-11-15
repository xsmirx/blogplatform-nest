import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import {
  makeBlogDto,
  tick,
  type BlogViewModel,
  type Paginator,
} from '../../helpers/data.js';
import {
  expectedBlogView,
  expectedEmptyPaginator,
} from '../../helpers/expected.js';

type BlogsPage = Paginator<BlogViewModel>;

describe('GET /blogs — список блогов (публичный)', () => {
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

  describe('200 — структура ответа', () => {
    it('не требует авторизации', async () => {
      await blogs.getAll().expect(200);
    });

    it('пустая база: пустой пагинатор с дефолтами', async () => {
      const response = await blogs.getAll().expect(200);

      expect(response.body).toEqual(
        expectedEmptyPaginator(1, DEFAULT_PAGE_SIZE),
      );
    });

    it('элементы соответствуют BlogViewModel', async () => {
      const dto = makeBlogDto(1);
      await blogs.createAndGet(dto);

      const response = await blogs.getAll().expect(200);
      const body = response.body as BlogsPage;

      expect(body.items).toHaveLength(1);
      expect(body.items[0]).toEqual(expectedBlogView(dto));
    });

    it('pagesCount считается как ceil(totalCount / pageSize)', async () => {
      await blogs.createMany(12);

      const response = await blogs.getAll({ pageSize: 5 }).expect(200);
      const body = response.body as BlogsPage;

      expect(body.totalCount).toBe(12);
      expect(body.pageSize).toBe(5);
      expect(body.pagesCount).toBe(3);
    });

    it('не содержит лишних полей верхнего уровня', async () => {
      const response = await blogs.getAll().expect(200);

      expect(Object.keys(response.body as object).sort()).toEqual([
        'items',
        'page',
        'pageSize',
        'pagesCount',
        'totalCount',
      ]);
    });
  });

  describe('пагинация', () => {
    beforeEach(async () => {
      await blogs.createMany(5);
    });

    it('дефолтные значения: page=1, pageSize=10', async () => {
      const response = await blogs.getAll().expect(200);
      const body = response.body as BlogsPage;

      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(DEFAULT_PAGE_SIZE);
      expect(body.items).toHaveLength(5);
    });

    it('pageNumber=2 при pageSize=2 отдаёт вторую порцию', async () => {
      const page1 = await blogs.namesInList({ pageNumber: 1, pageSize: 2 });
      const page2 = await blogs.namesInList({ pageNumber: 2, pageSize: 2 });

      expect(page1).toEqual(['blog5', 'blog4']);
      expect(page2).toEqual(['blog3', 'blog2']);
    });

    it('последняя страница может быть неполной', async () => {
      const response = await blogs
        .getAll({ pageNumber: 3, pageSize: 2 })
        .expect(200);
      const body = response.body as BlogsPage;

      expect(body.items).toHaveLength(1);
      expect(body.page).toBe(3);
      expect(body.pagesCount).toBe(3);
    });

    it('страница за пределами диапазона — пустой items', async () => {
      const response = await blogs.getAll({ pageNumber: 99 }).expect(200);
      const body = response.body as BlogsPage;

      expect(body.items).toEqual([]);
      expect(body.totalCount).toBe(5);
      expect(body.page).toBe(99);
    });

    it('некорректный pageNumber откатывается к дефолту', async () => {
      const response = await blogs.getAll({ pageNumber: 'abc' }).expect(200);

      expect((response.body as BlogsPage).page).toBe(1);
    });
  });

  describe('ограничение pageSize', () => {
    it('pageSize больше 20 не отдаёт больше 20 элементов', async () => {
      await blogs.createMany(21);

      const response = await blogs.getAll({ pageSize: 100 }).expect(200);

      expect((response.body as BlogsPage).items.length).toBeLessThanOrEqual(
        MAX_PAGE_SIZE,
      );
    });
  });

  describe('сортировка', () => {
    beforeEach(async () => {
      // Имена в одном регистре — чтобы не зависеть от collation.
      await blogs.createAndGet(makeBlogDto(1, { name: 'bravo' }));
      await tick();
      await blogs.createAndGet(makeBlogDto(2, { name: 'alpha' }));
      await tick();
      await blogs.createAndGet(makeBlogDto(3, { name: 'charlie' }));
    });

    it('по умолчанию createdAt desc — новые первыми', async () => {
      expect(await blogs.namesInList()).toEqual(['charlie', 'alpha', 'bravo']);
    });

    it('sortDirection=asc', async () => {
      expect(await blogs.namesInList({ sortDirection: 'asc' })).toEqual([
        'bravo',
        'alpha',
        'charlie',
      ]);
    });

    it('sortBy=name + asc', async () => {
      expect(
        await blogs.namesInList({ sortBy: 'name', sortDirection: 'asc' }),
      ).toEqual(['alpha', 'bravo', 'charlie']);
    });

    it('sortBy=name + desc', async () => {
      expect(
        await blogs.namesInList({ sortBy: 'name', sortDirection: 'desc' }),
      ).toEqual(['charlie', 'bravo', 'alpha']);
    });

    it('sortBy=name без sortDirection — по умолчанию desc', async () => {
      expect(await blogs.namesInList({ sortBy: 'name' })).toEqual([
        'charlie',
        'bravo',
        'alpha',
      ]);
    });

    it('sortBy=websiteUrl + asc', async () => {
      expect(
        await blogs.namesInList({ sortBy: 'websiteUrl', sortDirection: 'asc' }),
      ).toEqual(['bravo', 'alpha', 'charlie']);
    });

    it('неизвестный sortBy не ломает запрос', async () => {
      const response = await blogs.getAll({ sortBy: 'nonExistingField' });

      expect(response.status).toBe(200);
      expect((response.body as BlogsPage).items).toHaveLength(3);
    });
  });

  describe('поиск: searchNameTerm', () => {
    beforeEach(async () => {
      await blogs.createAndGet(makeBlogDto(1, { name: 'NestJS tips' }));
      await blogs.createAndGet(makeBlogDto(2, { name: 'Express' }));
      await blogs.createAndGet(makeBlogDto(3, { name: 'nest deep' }));
    });

    it('находит по вхождению в любой позиции', async () => {
      expect(await blogs.namesInList({ searchNameTerm: 'xpre' })).toEqual([
        'Express',
      ]);
    });

    it('поиск регистронезависимый', async () => {
      const names = await blogs.namesInList({ searchNameTerm: 'NEST' });

      expect(names.sort()).toEqual(['NestJS tips', 'nest deep'].sort());
    });

    it('totalCount и pagesCount учитывают только найденные', async () => {
      const response = await blogs
        .getAll({ searchNameTerm: 'nest', pageSize: 1 })
        .expect(200);
      const body = response.body as BlogsPage;

      expect(body.totalCount).toBe(2);
      expect(body.pagesCount).toBe(2);
      expect(body.items).toHaveLength(1);
    });

    it('ничего не найдено — пустой пагинатор', async () => {
      const response = await blogs
        .getAll({ searchNameTerm: 'nothing' })
        .expect(200);

      expect(response.body).toEqual(expectedEmptyPaginator());
    });

    it('не ищет по description', async () => {
      expect(
        await blogs.namesInList({ searchNameTerm: 'description' }),
      ).toEqual([]);
    });

    it('спецсимволы regex в терме не ломают запрос', async () => {
      await blogs.getAll({ searchNameTerm: '.*(' }).expect(200);
    });
  });
});
