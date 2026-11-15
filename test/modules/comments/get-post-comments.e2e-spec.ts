import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../../setup/constants.js';
import {
  AuthTestManager,
  type LoggedInUser,
} from '../../helpers/auth.test-manager.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makeCommentDto,
  makePostDto,
  nonExistingObjectId,
  type BlogViewModel,
  type CommentViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';
import {
  expectedCommentView,
  expectedEmptyPaginator,
} from '../../helpers/expected.js';

type CommentsPage = Paginator<CommentViewModel>;

describe('GET /posts/{postId}/comments — комментарии поста (публичный)', () => {
  let ctx: TestAppContext;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let blog: BlogViewModel;
  let post: PostViewModel;
  let user: LoggedInUser;

  beforeAll(async () => {
    ctx = await initApp();
    auth = new AuthTestManager(ctx);
    blogs = new BlogsTestManager(ctx);
    posts = new PostsTestManager(ctx);
  });

  afterAll(async () => {
    await closeApp(ctx);
  });

  beforeEach(async () => {
    await clearDb(ctx);
    user = await auth.createUserWithToken(1);
    blog = await blogs.createAndGet(makeBlogDto(1));
    post = await posts.createAndGet(makePostDto(1, blog.id));
  });

  describe('200 — структура ответа', () => {
    it('не требует авторизации; пустой пагинатор с дефолтами', async () => {
      const response = await posts.getComments(post.id).expect(200);

      expect(response.body).toEqual(
        expectedEmptyPaginator(1, DEFAULT_PAGE_SIZE),
      );
    });

    it('элементы соответствуют CommentViewModel', async () => {
      const dto = makeCommentDto(1);
      await posts.createCommentAndGet(post.id, user.token, dto);

      const response = await posts.getComments(post.id).expect(200);

      expect((response.body as CommentsPage).items).toEqual([
        expectedCommentView(dto.content, {
          userId: user.userId,
          userLogin: user.login,
        }),
      ]);
    });

    it('возвращает только комментарии этого поста', async () => {
      const other = await posts.createAndGet(makePostDto(2, blog.id));
      await posts.createManyComments(post.id, user.token, 2, 1);
      await posts.createManyComments(other.id, user.token, 3, 10);

      const response = await posts.getComments(post.id).expect(200);

      expect((response.body as CommentsPage).totalCount).toBe(2);
    });

    it('комментарии разных пользователей содержат свой commentatorInfo', async () => {
      const user2 = await auth.createUserWithToken(2);
      await posts.createCommentAndGet(post.id, user.token, makeCommentDto(1));
      await posts.createCommentAndGet(post.id, user2.token, makeCommentDto(2));

      const response = await posts
        .getComments(post.id, { sortDirection: 'asc' })
        .expect(200);
      const items = (response.body as CommentsPage).items;

      expect(items.map((c) => c.commentatorInfo)).toEqual([
        { userId: user.userId, userLogin: user.login },
        { userId: user2.userId, userLogin: user2.login },
      ]);
    });
  });

  describe('404', () => {
    it('несуществующий пост', async () => {
      await posts.getComments(nonExistingObjectId()).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await posts.getComments('not-an-object-id').expect(404);
    });
  });

  describe('пагинация и сортировка', () => {
    let created: CommentViewModel[];

    beforeEach(async () => {
      created = await posts.createManyComments(post.id, user.token, 5);
    });

    it('по умолчанию createdAt desc', async () => {
      expect(await posts.commentContentsInList(post.id)).toEqual(
        [...created].reverse().map((c) => c.content),
      );
    });

    it('sortDirection=asc', async () => {
      expect(
        await posts.commentContentsInList(post.id, { sortDirection: 'asc' }),
      ).toEqual(created.map((c) => c.content));
    });

    it('sortBy=content + asc', async () => {
      const contents = created.map((c) => c.content).sort();

      expect(
        await posts.commentContentsInList(post.id, {
          sortBy: 'content',
          sortDirection: 'asc',
        }),
      ).toEqual(contents);
    });

    it('pageNumber + pageSize', async () => {
      const response = await posts
        .getComments(post.id, { pageNumber: 2, pageSize: 2 })
        .expect(200);
      const body = response.body as CommentsPage;

      expect(body).toMatchObject({
        page: 2,
        pageSize: 2,
        totalCount: 5,
        pagesCount: 3,
      });
      expect(body.items.map((c) => c.id)).toEqual([
        created[2]!.id,
        created[1]!.id,
      ]);
    });

    it('pageSize больше 20 не отдаёт больше 20 элементов', async () => {
      await posts.createManyComments(post.id, user.token, 16, 10);

      const response = await posts
        .getComments(post.id, { pageSize: 100 })
        .expect(200);

      expect((response.body as CommentsPage).items.length).toBeLessThanOrEqual(
        MAX_PAGE_SIZE,
      );
    });
  });
});
