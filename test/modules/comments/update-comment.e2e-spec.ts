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
  makePostDto,
  nonExistingObjectId,
  repeat,
  type CommentViewModel,
} from '../../helpers/data.js';
import { expectErrorsForFields } from '../../helpers/expected.js';

describe('PUT /comments/{commentId} — обновление комментария (Bearer)', () => {
  let ctx: TestAppContext;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let comments: CommentsTestManager;
  let owner: LoggedInUser;
  let stranger: LoggedInUser;
  let comment: CommentViewModel;

  const updateDto = { content: 'this is the updated comment content' };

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
    owner = await auth.createUserWithToken(1);
    stranger = await auth.createUserWithToken(2);
    const blog = await blogs.createAndGet(makeBlogDto(1));
    const post = await posts.createAndGet(makePostDto(1, blog.id));
    comment = await posts.createCommentAndGet(post.id, owner.token);
  });

  describe('204 — успешное обновление', () => {
    it('возвращает 204 с пустым телом', async () => {
      const response = await comments
        .update(comment.id, updateDto, owner.token)
        .expect(204);

      expect(response.body).toEqual({});
    });

    it('изменения видны в GET /comments/{id}', async () => {
      await comments.update(comment.id, updateDto, owner.token).expect(204);

      expect(await comments.getByIdAndGet(comment.id)).toEqual({
        ...comment,
        ...updateDto,
      });
    });

    it('не меняет id, createdAt, commentatorInfo', async () => {
      await comments.update(comment.id, updateDto, owner.token).expect(204);

      const updated = await comments.getByIdAndGet(comment.id);

      expect(updated.id).toBe(comment.id);
      expect(updated.createdAt).toBe(comment.createdAt);
      expect(updated.commentatorInfo).toEqual(comment.commentatorInfo);
    });
  });

  describe('403 — чужой комментарий', () => {
    it('другой пользователь не может редактировать', async () => {
      await comments.update(comment.id, updateDto, stranger.token).expect(403);
    });

    it('комментарий не изменяется при 403', async () => {
      await comments.update(comment.id, updateDto, stranger.token).expect(403);

      expect(await comments.getByIdAndGet(comment.id)).toEqual(comment);
    });
  });

  describe('401 — Bearer', () => {
    it('без токена', async () => {
      await comments.update(comment.id, updateDto).expect(401);
    });

    it('невалидный токен', async () => {
      await comments.update(comment.id, updateDto, 'not-a-jwt').expect(401);
    });

    it('Basic вместо Bearer', async () => {
      await ctx
        .http()
        .put(`/comments/${comment.id}`)
        .auth(VALID_BASIC_AUTH.username, VALID_BASIC_AUTH.password)
        .send(updateDto)
        .expect(401);
    });
  });

  describe('404', () => {
    it('несуществующий комментарий', async () => {
      await comments
        .update(nonExistingObjectId(), updateDto, owner.token)
        .expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await comments
        .update('not-an-object-id', updateDto, owner.token)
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
      ['только пробелы', { content: repeat(' ', 25) }],
      ['поле отсутствует', {}],
    ])('%s', async (_name, body) => {
      const response = await comments
        .update(comment.id, body, owner.token)
        .expect(400);

      expectErrorsForFields(response.body, ['content']);
    });

    it('комментарий не изменяется при 400', async () => {
      await comments.update(comment.id, {}, owner.token).expect(400);

      expect(await comments.getByIdAndGet(comment.id)).toEqual(comment);
    });
  });
});
