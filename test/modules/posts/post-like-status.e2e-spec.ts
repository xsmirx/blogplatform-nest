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
import {
  makeBlogDto,
  makePostDto,
  nonExistingObjectId,
  tick,
  type BlogViewModel,
  type Paginator,
  type PostViewModel,
} from '../../helpers/data.js';
import {
  expectErrorsForFields,
  expectIsoDate,
} from '../../helpers/expected.js';

describe('PUT /posts/{postId}/like-status — лайки постов (Bearer)', () => {
  let ctx: TestAppContext;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let blog: BlogViewModel;
  let post: PostViewModel;
  let user1: LoggedInUser;
  let user2: LoggedInUser;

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
    user1 = await auth.createUserWithToken(1);
    user2 = await auth.createUserWithToken(2);
    blog = await blogs.createAndGet(makeBlogDto(1));
    post = await posts.createAndGet(makePostDto(1, blog.id));
  });

  describe('204 — базовые операции', () => {
    it('возвращает 204 с пустым телом', async () => {
      const response = await posts
        .likeStatus(post.id, { likeStatus: 'Like' }, user1.token)
        .expect(204);

      expect(response.body).toEqual({});
    });

    it('Like увеличивает likesCount, myStatus=Like для автора лайка', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 1,
        dislikesCount: 0,
        myStatus: 'Like',
      });
    });

    it('Dislike увеличивает dislikesCount, myStatus=Dislike', async () => {
      await posts.like(post.id, 'Dislike', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 0,
        dislikesCount: 1,
        myStatus: 'Dislike',
      });
    });

    it('Like → Dislike: лайк снимается, дизлайк ставится', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'Dislike', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 0,
        dislikesCount: 1,
        myStatus: 'Dislike',
      });
    });

    it('Dislike → Like', async () => {
      await posts.like(post.id, 'Dislike', user1.token);
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 1,
        dislikesCount: 0,
        myStatus: 'Like',
      });
    });

    it('повторный Like не увеличивает счётчик', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo.likesCount).toBe(1);
    });

    it('повторный Dislike не увеличивает счётчик', async () => {
      await posts.like(post.id, 'Dislike', user1.token);
      await posts.like(post.id, 'Dislike', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo.dislikesCount).toBe(1);
    });

    it('None снимает лайк', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'None', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toEqual({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
        newestLikes: [],
      });
    });

    it('None снимает дизлайк', async () => {
      await posts.like(post.id, 'Dislike', user1.token);
      await posts.like(post.id, 'None', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
      });
    });

    it('None без предыдущей реакции — 204 и ничего не меняет', async () => {
      await posts.like(post.id, 'None', user1.token);

      const view = await posts.getByIdAndGet(post.id, user1.token);

      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 0,
        dislikesCount: 0,
        myStatus: 'None',
      });
    });
  });

  describe('счётчики и myStatus для разных пользователей', () => {
    it('реакции разных пользователей суммируются', async () => {
      const user3 = await auth.createUserWithToken(3);

      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'Like', user2.token);
      await posts.like(post.id, 'Dislike', user3.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.likesCount).toBe(2);
      expect(view.extendedLikesInfo.dislikesCount).toBe(1);
    });

    it('myStatus — статус именно текущего пользователя', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'Dislike', user2.token);

      const forUser1 = await posts.getByIdAndGet(post.id, user1.token);
      const forUser2 = await posts.getByIdAndGet(post.id, user2.token);

      expect(forUser1.extendedLikesInfo.myStatus).toBe('Like');
      expect(forUser2.extendedLikesInfo.myStatus).toBe('Dislike');
    });

    it('для анонимного запроса myStatus=None', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.likesCount).toBe(1);
      expect(view.extendedLikesInfo.myStatus).toBe('None');
    });

    it('для пользователя без реакции myStatus=None', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id, user2.token);

      expect(view.extendedLikesInfo.myStatus).toBe('None');
    });

    it('лайк одного поста не влияет на другой', async () => {
      const other = await posts.createAndGet(makePostDto(2, blog.id));

      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(other.id, user1.token);
      expect(view.extendedLikesInfo).toMatchObject({
        likesCount: 0,
        myStatus: 'None',
      });
    });
  });

  describe('newestLikes — последние 3 лайка', () => {
    it('содержит LikeDetailsViewModel лайкнувшего пользователя', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id);
      const newest = view.extendedLikesInfo.newestLikes;

      expect(newest).toEqual([
        {
          addedAt: expect.any(String),
          userId: user1.userId,
          login: user1.login,
        },
      ]);
      expectIsoDate(newest[0]!.addedAt);
    });

    it('отсортированы от новых к старым', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await tick();
      await posts.like(post.id, 'Like', user2.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.newestLikes.map((l) => l.login)).toEqual([
        user2.login,
        user1.login,
      ]);
    });

    it('не больше трёх, при этом likesCount считает все', async () => {
      const user3 = await auth.createUserWithToken(3);
      const user4 = await auth.createUserWithToken(4);

      for (const u of [user1, user2, user3, user4]) {
        await posts.like(post.id, 'Like', u.token);
        await tick();
      }

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.likesCount).toBe(4);
      expect(view.extendedLikesInfo.newestLikes.map((l) => l.login)).toEqual([
        user4.login,
        user3.login,
        user2.login,
      ]);
    });

    it('дизлайки в newestLikes не попадают', async () => {
      await posts.like(post.id, 'Dislike', user1.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.newestLikes).toEqual([]);
    });

    it('снятый лайк (None) пропадает из newestLikes', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'Like', user2.token);
      await posts.like(post.id, 'None', user1.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.newestLikes.map((l) => l.login)).toEqual([
        user2.login,
      ]);
    });

    it('лайк, сменённый на дизлайк, пропадает из newestLikes', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await posts.like(post.id, 'Dislike', user1.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.newestLikes).toEqual([]);
    });

    it('повторный Like не дублирует запись и не двигает её наверх', async () => {
      await posts.like(post.id, 'Like', user1.token);
      await tick();
      await posts.like(post.id, 'Like', user2.token);
      await tick();
      await posts.like(post.id, 'Like', user1.token);

      const view = await posts.getByIdAndGet(post.id);

      expect(view.extendedLikesInfo.newestLikes.map((l) => l.login)).toEqual([
        user2.login,
        user1.login,
      ]);
    });

    it('newestLikes одинаковый для всех, независимо от токена', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const anon = await posts.getByIdAndGet(post.id);
      const forUser2 = await posts.getByIdAndGet(post.id, user2.token);

      expect(forUser2.extendedLikesInfo.newestLikes).toEqual(
        anon.extendedLikesInfo.newestLikes,
      );
    });
  });

  describe('лайки видны в списках', () => {
    it('GET /posts отдаёт счётчики и myStatus текущего пользователя', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const response = await posts.getAll({}, user1.token).expect(200);
      const item = (response.body as Paginator<PostViewModel>).items[0]!;

      expect(item.extendedLikesInfo).toMatchObject({
        likesCount: 1,
        myStatus: 'Like',
      });
      expect(item.extendedLikesInfo.newestLikes).toHaveLength(1);
    });

    it('GET /posts без токена — myStatus=None', async () => {
      await posts.like(post.id, 'Like', user1.token);

      const response = await posts.getAll().expect(200);
      const item = (response.body as Paginator<PostViewModel>).items[0]!;

      expect(item.extendedLikesInfo.likesCount).toBe(1);
      expect(item.extendedLikesInfo.myStatus).toBe('None');
    });

    it('GET /blogs/{blogId}/posts отдаёт счётчики и myStatus', async () => {
      await posts.like(post.id, 'Dislike', user1.token);

      const response = await blogs
        .getPosts(blog.id, {}, user1.token)
        .expect(200);
      const item = (response.body as Paginator<PostViewModel>).items[0]!;

      expect(item.extendedLikesInfo).toMatchObject({
        dislikesCount: 1,
        myStatus: 'Dislike',
      });
    });
  });

  describe('401 — Bearer', () => {
    it('без токена', async () => {
      await posts.likeStatus(post.id, { likeStatus: 'Like' }).expect(401);
    });

    it('невалидный токен', async () => {
      await posts
        .likeStatus(post.id, { likeStatus: 'Like' }, 'not-a-jwt')
        .expect(401);
    });

    it('Basic вместо Bearer', async () => {
      await ctx
        .http()
        .put(`/posts/${post.id}/like-status`)
        .auth(VALID_BASIC_AUTH.username, VALID_BASIC_AUTH.password)
        .send({ likeStatus: 'Like' })
        .expect(401);
    });

    it('не меняет счётчики при 401', async () => {
      await posts.likeStatus(post.id, { likeStatus: 'Like' }).expect(401);

      const view = await posts.getByIdAndGet(post.id);
      expect(view.extendedLikesInfo.likesCount).toBe(0);
    });
  });

  describe('404', () => {
    it('несуществующий пост', async () => {
      await posts
        .likeStatus(nonExistingObjectId(), { likeStatus: 'Like' }, user1.token)
        .expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await posts
        .likeStatus('not-an-object-id', { likeStatus: 'Like' }, user1.token)
        .expect(404);
    });
  });

  describe('400 — валидация likeStatus', () => {
    it.each([
      ['поле отсутствует', {}],
      ['пустая строка', { likeStatus: '' }],
      ['значение не из enum', { likeStatus: 'Unknown' }],
      ['регистр не совпадает', { likeStatus: 'like' }],
      ['не строка', { likeStatus: 1 }],
    ])('%s', async (_name, body) => {
      const response = await posts
        .likeStatus(post.id, body, user1.token)
        .expect(400);

      expectErrorsForFields(response.body, ['likeStatus']);
    });
  });
});
