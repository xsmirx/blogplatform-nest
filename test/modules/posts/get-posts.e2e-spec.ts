import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makePostDto,
  tick,
  type BlogViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';
import {
  expectedEmptyPaginator,
  expectedPostView,
} from '../../helpers/expected.js';

type PostsPage = Paginator<PostViewModel>;

describe('GET /posts — список всех постов (публичный)', () => {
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

  describe('200 — структура ответа', () => {
    it('пустая база: пустой пагинатор с дефолтами', async () => {
      const response = await posts.getAll().expect(200);

      expect(response.body).toEqual(
        expectedEmptyPaginator(1, DEFAULT_PAGE_SIZE),
      );
    });

    it('элементы соответствуют PostViewModel', async () => {
      const dto = makePostDto(1, blog.id);
      await posts.createAndGet(dto);

      const response = await posts.getAll().expect(200);

      expect((response.body as PostsPage).items).toEqual([
        expectedPostView(dto, blog),
      ]);
    });

    it('возвращает посты всех блогов', async () => {
      const other = await blogs.createAndGet(makeBlogDto(2));
      await posts.createMany(blog.id, 2, 1);
      await posts.createMany(other.id, 3, 10);

      const response = await posts.getAll().expect(200);

      expect((response.body as PostsPage).totalCount).toBe(5);
    });
  });

  describe('пагинация', () => {
    beforeEach(async () => {
      await posts.createMany(blog.id, 5);
    });

    it('дефолтные значения: page=1, pageSize=10', async () => {
      const response = await posts.getAll().expect(200);
      const body = response.body as PostsPage;

      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(DEFAULT_PAGE_SIZE);
      expect(body.items).toHaveLength(5);
    });

    it('pageNumber=2 при pageSize=2 отдаёт вторую порцию', async () => {
      expect(await posts.titlesInList({ pageNumber: 2, pageSize: 2 })).toEqual([
        'post3',
        'post2',
      ]);
    });

    it('pagesCount = ceil(totalCount / pageSize)', async () => {
      const response = await posts.getAll({ pageSize: 2 }).expect(200);

      expect(response.body).toMatchObject({
        pagesCount: 3,
        totalCount: 5,
        pageSize: 2,
      });
    });
  });

  describe('ограничение pageSize', () => {
    it('pageSize больше 20 не отдаёт больше 20 элементов', async () => {
      await posts.createMany(blog.id, 21);

      const response = await posts.getAll({ pageSize: 100 }).expect(200);

      expect((response.body as PostsPage).items.length).toBeLessThanOrEqual(
        MAX_PAGE_SIZE,
      );
    });
  });

  describe('сортировка', () => {
    beforeEach(async () => {
      const blogB = await blogs.createAndGet(makeBlogDto(2, { name: 'bbb' }));
      const blogA = await blogs.createAndGet(makeBlogDto(3, { name: 'aaa' }));

      await posts.createAndGet(makePostDto(1, blogB.id, { title: 'bravo' }));
      await tick();
      await posts.createAndGet(makePostDto(2, blogA.id, { title: 'charlie' }));
      await tick();
      await posts.createAndGet(makePostDto(3, blogB.id, { title: 'alpha' }));
    });

    it('по умолчанию createdAt desc', async () => {
      expect(await posts.titlesInList()).toEqual(['alpha', 'charlie', 'bravo']);
    });

    it('sortDirection=asc', async () => {
      expect(await posts.titlesInList({ sortDirection: 'asc' })).toEqual([
        'bravo',
        'charlie',
        'alpha',
      ]);
    });

    it('sortBy=title + asc', async () => {
      expect(
        await posts.titlesInList({ sortBy: 'title', sortDirection: 'asc' }),
      ).toEqual(['alpha', 'bravo', 'charlie']);
    });

    it('sortBy=blogName + asc', async () => {
      const titles = await posts.titlesInList({
        sortBy: 'blogName',
        sortDirection: 'asc',
      });

      expect(titles[0]).toBe('charlie');
      expect(titles.slice(1).sort()).toEqual(['alpha', 'bravo']);
    });

    it('неизвестный sortBy не ломает запрос', async () => {
      const response = await posts.getAll({ sortBy: 'nonExistingField' });

      expect(response.status).toBe(200);
      expect((response.body as PostsPage).items).toHaveLength(3);
    });
  });
});
