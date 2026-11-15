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
import { expectErrorsForFields } from '../../helpers/expected.js';

describe('PUT /comments/{commentId}/like-status — лайки комментариев (Bearer)', () => {
  let ctx: TestAppContext;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let comments: CommentsTestManager;
  let user1: LoggedInUser;
  let user2: LoggedInUser;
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
    user1 = await auth.createUserWithToken(1);
    user2 = await auth.createUserWithToken(2);
    const blog = await blogs.createAndGet(makeBlogDto(1));
    post = await posts.createAndGet(makePostDto(1, blog.id));
    comment = await posts.createCommentAndGet(post.id, user1.token);
  });

  describe('204 — базовые операции', () => {
    it('возвращает 204 с пустым телом', async () => {
      const response = await comments
        .likeStatus(comment.id, { likeStatus: 'Like' }, user1.token)
        .expect(204);

      expect(response.body).toEqual({});
    });

    it('Like: likesCount=1, myStatus=Like', async () => {
      await comments.like(comment.id, 'Like', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo).toEqual({
        likesCount: 1,
        dislikesCount: 0,
        myStatus: 'Like',
      });
    });

    it('Dislike: dislikesCount=1, myStatus=Dislike', async () => {
      await comments.like(comment.id, 'Dislike', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 1,
        myStatus: 'Dislike',
      });
    });

    it('Like → Dislike', async () => {
      await comments.like(comment.id, 'Like', user1.token);
      await comments.like(comment.id, 'Dislike', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 1,
        myStatus: 'Dislike',
      });
    });

    it('Dislike → Like', async () => {
      await comments.like(comment.id, 'Dislike', user1.token);
      await comments.like(comment.id, 'Like', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo).toEqual({
        likesCount: 1,
        dislikesCount: 0,
        myStatus: 'Like',
      });
    });

    it('повторный Like не увеличивает счётчик', async () => {
      await comments.like(comment.id, 'Like', user1.token);
      await comments.like(comment.id, 'Like', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo.likesCount).toBe(1);
    });

    it('None снимает реакцию', async () => {
      await comments.like(comment.id, 'Like', user1.token);
      await comments.like(comment.id, 'None', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
      });
    });

    it('None без предыдущей реакции — 204 и ничего не меняет', async () => {
      await comments.like(comment.id, 'None', user1.token);

      const view = await comments.getByIdAndGet(comment.id, user1.token);

      expect(view.likesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
      });
    });

    it('лайкать можно и чужие комментарии', async () => {
      await comments.like(comment.id, 'Like', user2.token);

      const view = await comments.getByIdAndGet(comment.id, user2.token);

      expect(view.likesInfo.myStatus).toBe('Like');
    });
  });

  describe('счётчики и myStatus для разных пользователей', () => {
    it('реакции разных пользователей суммируются', async () => {
      const user3 = await auth.createUserWithToken(3);

      await comments.like(comment.id, 'Like', user1.token);
      await comments.like(comment.id, 'Like', user2.token);
      await comments.like(comment.id, 'Dislike', user3.token);

      const view = await comments.getByIdAndGet(comment.id);

      expect(view.likesInfo).toEqual({
        likesCount: 2,
        dislikesCount: 1,
        myStatus: 'None',
      });
    });

    it('myStatus — статус именно текущего пользователя', async () => {
      await comments.like(comment.id, 'Like', user1.token);
      await comments.like(comment.id, 'Dislike', user2.token);

      const forUser1 = await comments.getByIdAndGet(comment.id, user1.token);
      const forUser2 = await comments.getByIdAndGet(comment.id, user2.token);

      expect(forUser1.likesInfo.myStatus).toBe('Like');
      expect(forUser2.likesInfo.myStatus).toBe('Dislike');
    });

    it('для анонимного запроса myStatus=None', async () => {
      await comments.like(comment.id, 'Like', user1.token);

      const view = await comments.getByIdAndGet(comment.id);

      expect(view.likesInfo.myStatus).toBe('None');
    });

    it('лайк комментария не влияет на лайки поста', async () => {
      await comments.like(comment.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 0,
        myStatus: 'None',
      });
    });
  });

  describe('лайки видны в GET /posts/{postId}/comments', () => {
    it('счётчики и myStatus текущего пользователя', async () => {
      await comments.like(comment.id, 'Dislike', user2.token);

      const response = await posts
        .getComments(post.id, {}, user2.token)
        .expect(200);
      const item = (response.body as Paginator<CommentViewModel>).items[0]!;

      expect(item.likesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 1,
        myStatus: 'Dislike',
      });
    });

    it('без токена — myStatus=None', async () => {
      await comments.like(comment.id, 'Like', user2.token);

      const response = await posts.getComments(post.id).expect(200);
      const item = (response.body as Paginator<CommentViewModel>).items[0]!;

      expect(item.likesInfo).toEqual({
        likesCount: 1,
        dislikesCount: 0,
        myStatus: 'None',
      });
    });
  });

  describe('401 — Bearer', () => {
    it('без токена', async () => {
      await comments.likeStatus(comment.id, { likeStatus: 'Like' }).expect(401);
    });

    it('невалидный токен', async () => {
      await comments
        .likeStatus(comment.id, { likeStatus: 'Like' }, 'not-a-jwt')
        .expect(401);
    });

    it('Basic вместо Bearer', async () => {
      await ctx
        .http()
        .put(`/comments/${comment.id}/like-status`)
        .auth(VALID_BASIC_AUTH.username, VALID_BASIC_AUTH.password)
        .send({ likeStatus: 'Like' })
        .expect(401);
    });
  });

  describe('404', () => {
    it('несуществующий комментарий', async () => {
      await comments
        .likeStatus(nonExistingObjectId(), { likeStatus: 'Like' }, user1.token)
        .expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await comments
        .likeStatus('not-an-object-id', { likeStatus: 'Like' }, user1.token)
        .expect(404);
    });
  });

  describe('400 — валидация likeStatus', () => {
    it.each([
      ['поле отсутствует', {}],
      ['пустая строка', { likeStatus: '' }],
      ['значение не из enum', { likeStatus: 'Unknown' }],
      ['регистр не совпадает', { likeStatus: 'dislike' }],
      ['не строка', { likeStatus: true }],
    ])('%s', async (_name, body) => {
      const response = await comments
        .likeStatus(comment.id, body, user1.token)
        .expect(400);

      expectErrorsForFields(response.body, ['likeStatus']);
    });
  });
});
