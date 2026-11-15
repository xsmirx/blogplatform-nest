import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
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
  type PostViewModel,
} from '../../helpers/data.js';
import { expectedCommentView } from '../../helpers/expected.js';

describe('GET /comments/{id} — комментарий по id (публичный)', () => {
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

  describe('200', () => {
    it('возвращает CommentViewModel без авторизации', async () => {
      const dto = makeCommentDto(1);
      const created = await posts.createCommentAndGet(post.id, user.token, dto);

      const response = await comments.getById(created.id).expect(200);

      expect(response.body).toEqual(
        expectedCommentView(dto.content, {
          userId: user.userId,
          userLogin: user.login,
        }),
      );
      expect(response.body).toEqual(created);
    });

    it('возвращает именно запрошенный комментарий', async () => {
      const [, second] = await posts.createManyComments(post.id, user.token, 3);

      const response = await comments.getById(second!.id).expect(200);

      expect(response.body).toEqual(second);
    });
  });

  describe('404', () => {
    it('несуществующий комментарий', async () => {
      await comments.getById(nonExistingObjectId()).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await comments.getById('not-an-object-id').expect(404);
    });

    it('удалённый комментарий', async () => {
      const created = await posts.createCommentAndGet(post.id, user.token);
      await comments.delete(created.id, user.token).expect(204);

      await comments.getById(created.id).expect(404);
    });
  });
});
