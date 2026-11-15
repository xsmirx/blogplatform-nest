import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import {
  COMMENT_CONSTRAINTS,
  VALID_BASIC_AUTH,
} from '../../setup/constants.js';
import {
  AuthTestManager,
  type LoggedInUser,
} from '../../helpers/auth.test-manager.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import { CommentsTestManager } from '../../helpers/comments.test-manager.js';
import {
  makeBlogDto,
  makeCommentDto,
  makePostDto,
  nonExistingObjectId,
  repeat,
  type CommentViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';
import {
  expectErrorsForFields,
  expectedCommentView,
  expectIsoDate,
} from '../../helpers/expected.js';

describe('POST /posts/{postId}/comments — создание комментария (Bearer)', () => {
  let ctx: TestAppContext;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let comments: CommentsTestManager;
  let post: PostViewModel;
  let user: LoggedInUser;

  beforeAll(async () => {
    ctx = await initApp();
    auth = new AuthTestManager(ctx);
    blogs = new BlogsTestManager(ctx);
    posts = new PostsTestManager(ctx);
    comments = new CommentsTestManager(ctx);
  });

  afterAll(async () => {
    await closeApp(ctx);
  });

  beforeEach(async () => {
    await clearDb(ctx);
    user = await auth.createUserWithToken(1);
    const blog = await blogs.createAndGet(makeBlogDto(1));
    post = await posts.createAndGet(makePostDto(1, blog.id));
  });

  describe('201 — успешное создание', () => {
    it('возвращает CommentViewModel с commentatorInfo текущего пользователя', async () => {
      const dto = makeCommentDto(1);

      const response = await posts
        .createComment(post.id, dto, user.token)
        .expect(201);

      expect(response.body).toEqual(
        expectedCommentView(dto.content, {
          userId: user.userId,
          userLogin: user.login,
        }),
      );
    });

    it('не содержит лишних полей (в т.ч. postId)', async () => {
      const response = await posts
        .createComment(post.id, makeCommentDto(1), user.token)
        .expect(201);

      expect(Object.keys(response.body as object).sort()).toEqual([
        'commentatorInfo',
        'content',
        'createdAt',
        'id',
        'likesInfo',
      ]);
    });

    it('likesInfo нового комментария: нули и None', async () => {
      const comment = await posts.createCommentAndGet(post.id, user.token);

      expect(comment.likesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
      });
    });

    it('createdAt — валидная ISO-строка', async () => {
      const comment = await posts.createCommentAndGet(post.id, user.token);

      expectIsoDate(comment.createdAt);
    });

    it('комментарий доступен через GET /comments/{id} и GET /posts/{id}/comments', async () => {
      const comment = await posts.createCommentAndGet(post.id, user.token);

      await comments
        .getById(comment.id)
        .expect(200)
        .expect((res) => expect(res.body).toEqual(comment));

      const list = await posts.getComments(post.id).expect(200);
      expect((list.body as Paginator<CommentViewModel>).items).toEqual([
        comment,
      ]);
    });

    it.each([
      ['ровно 20 символов', COMMENT_CONSTRAINTS.content.min],
      ['ровно 300 символов', COMMENT_CONSTRAINTS.content.max],
    ])('content %s', async (_name, length) => {
      await posts
        .createComment(post.id, { content: repeat('c', length) }, user.token)
        .expect(201);
    });
  });

  describe('401 — Bearer', () => {
    it('без токена', async () => {
      await posts.createComment(post.id, makeCommentDto(1)).expect(401);
    });

    it('невалидный токен', async () => {
      await posts
        .createComment(post.id, makeCommentDto(1), 'not-a-jwt')
        .expect(401);
    });

    it('Basic вместо Bearer', async () => {
      await ctx
        .http()
        .post(`/posts/${post.id}/comments`)
        .auth(VALID_BASIC_AUTH.username, VALID_BASIC_AUTH.password)
        .send(makeCommentDto(1))
        .expect(401);
    });

    it('401 проверяется раньше валидации тела', async () => {
      await posts.createComment(post.id, {}).expect(401);
    });

    it('не создаёт комментарий при 401', async () => {
      await posts.createComment(post.id, makeCommentDto(1)).expect(401);

      const list = await posts.getComments(post.id).expect(200);
      expect((list.body as Paginator<CommentViewModel>).totalCount).toBe(0);
    });
  });

  describe('404', () => {
    it('несуществующий пост', async () => {
      await posts
        .createComment(nonExistingObjectId(), makeCommentDto(1), user.token)
        .expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await posts
        .createComment('not-an-object-id', makeCommentDto(1), user.token)
        .expect(404);
    });

    it('удалённый пост', async () => {
      await posts.delete(post.id).expect(204);

      await posts
        .createComment(post.id, makeCommentDto(1), user.token)
        .expect(404);
    });
  });

  describe('400 — валидация content', () => {
    it.each([
      [
        'короче 20 символов',
        { content: repeat('c', COMMENT_CONSTRAINTS.content.min - 1) },
      ],
      [
        'длиннее 300 символов',
        { content: repeat('c', COMMENT_CONSTRAINTS.content.max + 1) },
      ],
      ['пустая строка', { content: '' }],
      ['только пробелы', { content: repeat(' ', 25) }],
      ['не строка', { content: 123 }],
      ['поле отсутствует', {}],
    ])('%s', async (_name, body) => {
      const response = await posts
        .createComment(post.id, body, user.token)
        .expect(400);

      expectErrorsForFields(response.body, ['content']);
    });

    it('не создаёт комментарий при 400', async () => {
      await posts.createComment(post.id, {}, user.token).expect(400);

      const list = await posts.getComments(post.id).expect(200);
      expect((list.body as Paginator<CommentViewModel>).totalCount).toBe(0);
    });
  });
});
