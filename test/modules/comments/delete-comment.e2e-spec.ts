import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { VALID_BASIC_AUTH } from '../../setup/constants.js';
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
  type CommentViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';

describe('DELETE /comments/{commentId} — удаление комментария (Bearer)', () => {
  let ctx: TestAppContext;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let comments: CommentsTestManager;
  let owner: LoggedInUser;
  let stranger: LoggedInUser;
  let post: PostViewModel;
  let comment: CommentViewModel;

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
    post = await posts.createAndGet(makePostDto(1, blog.id));
    comment = await posts.createCommentAndGet(post.id, owner.token);
  });

  describe('204 — успешное удаление', () => {
    it('возвращает 204 с пустым телом', async () => {
      const response = await comments
        .delete(comment.id, owner.token)
        .expect(204);

      expect(response.body).toEqual({});
    });

    it('комментарий исчезает из GET /comments/{id} и GET /posts/{id}/comments', async () => {
      await comments.delete(comment.id, owner.token).expect(204);

      await comments.getById(comment.id).expect(404);
      const list = await posts.getComments(post.id).expect(200);
      expect((list.body as Paginator<CommentViewModel>).totalCount).toBe(0);
    });

    it('удаляет только указанный комментарий', async () => {
      const other = await posts.createCommentAndGet(post.id, owner.token);

      await comments.delete(comment.id, owner.token).expect(204);

      await comments.getById(other.id).expect(200);
    });
  });

  describe('403 — чужой комментарий', () => {
    it('другой пользователь не может удалить', async () => {
      await comments.delete(comment.id, stranger.token).expect(403);
    });

    it('комментарий остаётся при 403', async () => {
      await comments.delete(comment.id, stranger.token).expect(403);

      await comments.getById(comment.id).expect(200);
    });
  });

  describe('401 — Bearer', () => {
    it('без токена', async () => {
      await comments.delete(comment.id).expect(401);
    });

    it('невалидный токен', async () => {
      await comments.delete(comment.id, 'not-a-jwt').expect(401);
    });

    it('Basic вместо Bearer', async () => {
      await ctx
        .http()
        .delete(`/comments/${comment.id}`)
        .auth(VALID_BASIC_AUTH.username, VALID_BASIC_AUTH.password)
        .expect(401);
    });

    it('комментарий остаётся при 401', async () => {
      await comments.delete(comment.id).expect(401);

      await comments.getById(comment.id).expect(200);
    });
  });

  describe('404', () => {
    it('несуществующий комментарий', async () => {
      await comments.delete(nonExistingObjectId(), owner.token).expect(404);
    });

    it('повторное удаление', async () => {
      await comments.delete(comment.id, owner.token).expect(204);
      await comments.delete(comment.id, owner.token).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await comments.delete('not-an-object-id', owner.token).expect(404);
    });
  });
});
