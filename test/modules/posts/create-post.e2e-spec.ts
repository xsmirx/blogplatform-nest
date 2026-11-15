import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import {
  INVALID_BASIC_AUTH,
  PATHS,
  POST_CONSTRAINTS,
} from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makePostDto,
  nonExistingObjectId,
  repeat,
  type BlogViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';
import {
  expectErrorsForFields,
  expectedPostView,
  expectIsoDate,
} from '../../helpers/expected.js';

describe('POST /posts — создание поста (Basic Auth)', () => {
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

  describe('201 — успешное создание', () => {
    it('возвращает PostViewModel с blogName из блога и пустыми лайками', async () => {
      const dto = makePostDto(1, blog.id);

      const response = await posts.create(dto).expect(201);

      expect(response.body).toEqual(expectedPostView(dto, blog));
    });

    it('не содержит лишних полей', async () => {
      const response = await posts.create(makePostDto(1, blog.id)).expect(201);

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

    it('extendedLikesInfo нового поста: нули, None, пустой newestLikes', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      expect(post.extendedLikesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
        newestLikes: [],
      });
    });

    it('createdAt — валидная ISO-строка', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      expectIsoDate(post.createdAt);
    });

    it('пост доступен через GET /posts/{id} и GET /blogs/{blogId}/posts', async () => {
      const post = await posts.createAndGet(makePostDto(1, blog.id));

      await posts
        .getById(post.id)
        .expect(200)
        .expect((res) => expect(res.body).toEqual(post));

      const byBlog = await blogs.getPosts(blog.id).expect(200);
      expect((byBlog.body as Paginator<PostViewModel>).items).toEqual([post]);
    });

    it('принимает граничные значения длины полей', async () => {
      await posts
        .create({
          title: repeat('t', POST_CONSTRAINTS.title.max),
          shortDescription: repeat('s', POST_CONSTRAINTS.shortDescription.max),
          content: repeat('c', POST_CONSTRAINTS.content.max),
          blogId: blog.id,
        })
        .expect(201);
    });
  });

  describe('401 — Basic Auth', () => {
    it('без заголовка Authorization', async () => {
      await posts.create(makePostDto(1, blog.id), null).expect(401);
    });

    it('с неверными credentials', async () => {
      await posts
        .create(makePostDto(1, blog.id), INVALID_BASIC_AUTH)
        .expect(401);
    });

    it('с Bearer-токеном вместо Basic', async () => {
      await ctx
        .http()
        .post(PATHS.posts)
        .set('Authorization', 'Bearer some.jwt.token')
        .send(makePostDto(1, blog.id))
        .expect(401);
    });

    it('401 проверяется раньше валидации тела', async () => {
      await posts.create({}, null).expect(401);
    });
  });

  describe('400 — валидация title / shortDescription / content', () => {
    it.each([
      ['title', { title: repeat('t', POST_CONSTRAINTS.title.max + 1) }],
      ['title', { title: '' }],
      ['title', { title: '   ' }],
      ['title', { title: 123 }],
      [
        'shortDescription',
        {
          shortDescription: repeat(
            's',
            POST_CONSTRAINTS.shortDescription.max + 1,
          ),
        },
      ],
      ['shortDescription', { shortDescription: '' }],
      ['shortDescription', { shortDescription: '   ' }],
      ['content', { content: repeat('c', POST_CONSTRAINTS.content.max + 1) }],
      ['content', { content: '' }],
      ['content', { content: '   ' }],
    ])('невалидное поле %s', async (field, override) => {
      const response = await posts
        .create({ ...makePostDto(1, blog.id), ...override })
        .expect(400);

      expectErrorsForFields(response.body, [field]);
    });
  });

  describe('400 — валидация blogId', () => {
    it('поле отсутствует', async () => {
      const { title, shortDescription, content } = makePostDto(1, blog.id);

      const response = await posts
        .create({ title, shortDescription, content })
        .expect(400);

      expectErrorsForFields(response.body, ['blogId']);
    });

    it('блог с таким id не существует', async () => {
      const response = await posts
        .create(makePostDto(1, nonExistingObjectId()))
        .expect(400);

      expectErrorsForFields(response.body, ['blogId']);
    });

    it('id некорректного формата — 400, а не 500', async () => {
      const response = await posts
        .create(makePostDto(1, 'not-an-object-id'))
        .expect(400);

      expectErrorsForFields(response.body, ['blogId']);
    });

    it('пустая строка', async () => {
      const response = await posts.create(makePostDto(1, '')).expect(400);

      expectErrorsForFields(response.body, ['blogId']);
    });
  });

  describe('400 — несколько невалидных полей сразу', () => {
    it('пустое тело — ошибки по всем полям', async () => {
      const response = await posts.create({}).expect(400);

      expectErrorsForFields(response.body, [
        'title',
        'shortDescription',
        'content',
        'blogId',
      ]);
    });

    it('не создаёт пост при 400', async () => {
      await posts.create({}).expect(400);

      const list = await posts.getAll().expect(200);
      expect((list.body as Paginator<PostViewModel>).totalCount).toBe(0);
    });
  });
});
