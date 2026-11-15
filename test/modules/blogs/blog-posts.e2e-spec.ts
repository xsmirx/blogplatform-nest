import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import {
  DEFAULT_PAGE_SIZE,
  INVALID_BASIC_AUTH,
  POST_CONSTRAINTS,
} from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import {
  makeBlogDto,
  makeBlogPostDto,
  nonExistingObjectId,
  repeat,
  type BlogViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';
import {
  expectErrorsForFields,
  expectedEmptyPaginator,
  expectedPostView,
  expectIsoDate,
} from '../../helpers/expected.js';

type PostsPage = Paginator<PostViewModel>;

describe('/blogs/{blogId}/posts — посты конкретного блога', () => {
  let ctx: TestAppContext;
  let blogs: BlogsTestManager;
  let blog: BlogViewModel;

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

  describe('POST — создание поста для блога (Basic Auth)', () => {
    describe('201', () => {
      it('возвращает PostViewModel с blogId/blogName из блога и пустыми лайками', async () => {
        const dto = makeBlogPostDto(1);

        const response = await blogs.createPost(blog.id, dto).expect(201);

        expect(response.body).toEqual(expectedPostView(dto, blog));
      });

      it('не содержит лишних полей', async () => {
        const response = await blogs
          .createPost(blog.id, makeBlogPostDto(1))
          .expect(201);

        expect(Object.keys(response.body as object).sort()).toEqual([
          'blogId',
          'blogName',
          'content',
          'createdAt',
          'extendedLikesInfo',
          'id',
          'shortDescription',
          'title',
        ]);
      });

      it('createdAt — валидная ISO-строка', async () => {
        const post = await blogs.createPostAndGet(blog.id);

        expectIsoDate(post.createdAt);
      });

      it('пост доступен через GET /posts/{id}', async () => {
        const post = await blogs.createPostAndGet(blog.id);

        const response = await ctx.http().get(`/posts/${post.id}`).expect(200);

        expect(response.body).toEqual(post);
      });

      it('принимает граничные значения длины полей', async () => {
        await blogs
          .createPost(blog.id, {
            title: repeat('t', POST_CONSTRAINTS.title.max),
            shortDescription: repeat(
              's',
              POST_CONSTRAINTS.shortDescription.max,
            ),
            content: repeat('c', POST_CONSTRAINTS.content.max),
          })
          .expect(201);
      });
    });

    describe('401 — Basic Auth', () => {
      it('без заголовка Authorization', async () => {
        await blogs.createPost(blog.id, makeBlogPostDto(1), null).expect(401);
      });

      it('с неверными credentials', async () => {
        await blogs
          .createPost(blog.id, makeBlogPostDto(1), INVALID_BASIC_AUTH)
          .expect(401);
      });

      it('401 проверяется раньше, чем существование блога', async () => {
        await blogs
          .createPost(nonExistingObjectId(), makeBlogPostDto(1), null)
          .expect(401);
      });
    });

    describe('404', () => {
      it('несуществующий блог', async () => {
        await blogs
          .createPost(nonExistingObjectId(), makeBlogPostDto(1))
          .expect(404);
      });

      it('id некорректного формата — 404, а не 500', async () => {
        await blogs
          .createPost('not-an-object-id', makeBlogPostDto(1))
          .expect(404);
      });
    });

    describe('400 — валидация BlogPostInputModel', () => {
      it.each([
        ['title', { title: repeat('t', POST_CONSTRAINTS.title.max + 1) }],
        ['title', { title: '' }],
        ['title', { title: '   ' }],
        [
          'shortDescription',
          {
            shortDescription: repeat(
              's',
              POST_CONSTRAINTS.shortDescription.max + 1,
            ),
          },
        ],
        ['shortDescription', { shortDescription: '   ' }],
        ['content', { content: repeat('c', POST_CONSTRAINTS.content.max + 1) }],
        ['content', { content: '   ' }],
      ])('невалидное поле %s', async (field, override) => {
        const response = await blogs
          .createPost(blog.id, { ...makeBlogPostDto(1), ...override })
          .expect(400);

        expectErrorsForFields(response.body, [field]);
      });

      it('пустое тело — ошибки по всем полям (blogId не требуется)', async () => {
        const response = await blogs.createPost(blog.id, {}).expect(400);

        expectErrorsForFields(response.body, [
          'title',
          'shortDescription',
          'content',
        ]);
      });

      it('не создаёт пост при 400', async () => {
        await blogs.createPost(blog.id, {}).expect(400);

        const response = await blogs.getPosts(blog.id).expect(200);
        expect((response.body as PostsPage).totalCount).toBe(0);
      });
    });
  });

  describe('GET — список постов блога (публичный)', () => {
    it('пустой блог: пустой пагинатор с дефолтами', async () => {
      const response = await blogs.getPosts(blog.id).expect(200);

      expect(response.body).toEqual(
        expectedEmptyPaginator(1, DEFAULT_PAGE_SIZE),
      );
    });

    it('элементы соответствуют PostViewModel', async () => {
      const dto = makeBlogPostDto(1);
      await blogs.createPostAndGet(blog.id, dto);

      const response = await blogs.getPosts(blog.id).expect(200);

      expect((response.body as PostsPage).items).toEqual([
        expectedPostView(dto, blog),
      ]);
    });

    it('возвращает только посты этого блога', async () => {
      const other = await blogs.createAndGet(makeBlogDto(2));
      await blogs.createManyPosts(blog.id, 2, 1);
      await blogs.createManyPosts(other.id, 3, 10);

      const response = await blogs.getPosts(blog.id).expect(200);
      const body = response.body as PostsPage;

      expect(body.totalCount).toBe(2);
      expect(body.items.every((p) => p.blogId === blog.id)).toBe(true);
    });

    it('404 для несуществующего блога', async () => {
      await blogs.getPosts(nonExistingObjectId()).expect(404);
    });

    it('404 для id некорректного формата', async () => {
      await blogs.getPosts('not-an-object-id').expect(404);
    });

    describe('пагинация и сортировка', () => {
      beforeEach(async () => {
        await blogs.createManyPosts(blog.id, 5);
      });

      it('по умолчанию createdAt desc', async () => {
        expect(await blogs.postTitlesInList(blog.id)).toEqual([
          'post5',
          'post4',
          'post3',
          'post2',
          'post1',
        ]);
      });

      it('sortDirection=asc', async () => {
        expect(
          await blogs.postTitlesInList(blog.id, { sortDirection: 'asc' }),
        ).toEqual(['post1', 'post2', 'post3', 'post4', 'post5']);
      });

      it('sortBy=title + asc', async () => {
        expect(
          await blogs.postTitlesInList(blog.id, {
            sortBy: 'title',
            sortDirection: 'asc',
          }),
        ).toEqual(['post1', 'post2', 'post3', 'post4', 'post5']);
      });

      it('pageNumber + pageSize', async () => {
        const response = await blogs
          .getPosts(blog.id, { pageNumber: 2, pageSize: 2 })
          .expect(200);
        const body = response.body as PostsPage;

        expect(body).toMatchObject({
          page: 2,
          pageSize: 2,
          totalCount: 5,
          pagesCount: 3,
        });
        expect(body.items.map((p) => p.title)).toEqual(['post3', 'post2']);
      });
    });
  });
});
