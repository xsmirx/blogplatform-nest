import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { PATHS } from '../../setup/constants.js';
import { UsersTestManager } from '../../helpers/users.test-manager.js';
import { AuthTestManager } from '../../helpers/auth.test-manager.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makePostDto,
  makeUserDto,
  type BlogViewModel,
  type Paginator,
  type PostViewModel,
  type UserViewModel,
} from '../../helpers/data.js';

describe('DELETE /testing/all-data — служебная очистка базы', () => {
  let ctx: TestAppContext;
  let users: UsersTestManager;
  let auth: AuthTestManager;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;

  beforeAll(async () => {
    ctx = await initApp();
    users = new UsersTestManager(ctx);
    auth = new AuthTestManager(ctx);
    blogs = new BlogsTestManager(ctx);
    posts = new PostsTestManager(ctx);
  });

  afterAll(async () => {
    await closeApp(ctx);
  });

  it('возвращает 204 и пустое тело', async () => {
    const response = await ctx.http().delete(PATHS.testingAllData).expect(204);

    expect(response.body).toEqual({});
  });

  it('не требует авторизации', async () => {
    await ctx.http().delete(PATHS.testingAllData).expect(204);
  });

  it('идемпотентна: повторный вызов на пустой базе тоже 204', async () => {
    await ctx.http().delete(PATHS.testingAllData).expect(204);
    await ctx.http().delete(PATHS.testingAllData).expect(204);
  });

  it('действительно удаляет данные', async () => {
    await ctx.http().delete(PATHS.testingAllData).expect(204);
    await users.createMany(3);

    const before = await users.getAll().expect(200);
    expect((before.body as Paginator<UserViewModel>).totalCount).toBe(3);

    await ctx.http().delete(PATHS.testingAllData).expect(204);

    const after = await users.getAll().expect(200);
    expect((after.body as Paginator<UserViewModel>).totalCount).toBe(0);
  });

  it('удаляет блоги, посты и комментарии', async () => {
    await ctx.http().delete(PATHS.testingAllData).expect(204);
    const user = await auth.createUserWithToken(1);
    const blog = await blogs.createAndGet(makeBlogDto(1));
    const post = await posts.createAndGet(makePostDto(1, blog.id));
    const comment = await posts.createCommentAndGet(post.id, user.token);

    await ctx.http().delete(PATHS.testingAllData).expect(204);

    const blogsList = await blogs.getAll().expect(200);
    expect((blogsList.body as Paginator<BlogViewModel>).totalCount).toBe(0);
    const postsList = await posts.getAll().expect(200);
    expect((postsList.body as Paginator<PostViewModel>).totalCount).toBe(0);
    await ctx.http().get(`${PATHS.comments}/${comment.id}`).expect(404);
  });

  it('после очистки приложение остаётся работоспособным', async () => {
    await ctx.http().delete(PATHS.testingAllData).expect(204);

    await users.create(makeUserDto(1)).expect(201);
  });
});
