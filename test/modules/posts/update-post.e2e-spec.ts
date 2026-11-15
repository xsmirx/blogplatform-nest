import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  clearDb,
  closeApp,
  initApp,
  type TestAppContext,
} from '../../setup/init-app.js';
import { INVALID_BASIC_AUTH, POST_CONSTRAINTS } from '../../setup/constants.js';
import { BlogsTestManager } from '../../helpers/blogs.test-manager.js';
import { PostsTestManager } from '../../helpers/posts.test-manager.js';
import {
  makeBlogDto,
  makePostDto,
  nonExistingObjectId,
  repeat,
  type BlogViewModel,
  type PostInputModel,
  type PostViewModel,
} from '../../helpers/data.js';
import { expectErrorsForFields } from '../../helpers/expected.js';

describe('PUT /posts/{id} — обновление поста (Basic Auth)', () => {
  let ctx: TestAppContext;
  let blogs: BlogsTestManager;
  let posts: PostsTestManager;
  let blog: BlogViewModel;
  let post: PostViewModel;
  let updateDto: PostInputModel;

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
    post = await posts.createAndGet(makePostDto(1, blog.id));
    updateDto = {
      title: 'updated title',
      shortDescription: 'updated short description',
      content: 'updated content',
      blogId: blog.id,
    };
  });

  describe('204 — успешное обновление', () => {
    it('возвращает 204 с пустым телом', async () => {
      const response = await posts.update(post.id, updateDto).expect(204);

      expect(response.body).toEqual({});
    });

    it('изменения видны в GET /posts/{id}', async () => {
      await posts.update(post.id, updateDto).expect(204);

      const response = await posts.getById(post.id).expect(200);

      expect(response.body).toEqual({ ...post, ...updateDto });
    });

    it('не меняет id и createdAt', async () => {
      await posts.update(post.id, updateDto).expect(204);

      const updated = await posts.getByIdAndGet(post.id);

      expect(updated.id).toBe(post.id);
      expect(updated.createdAt).toBe(post.createdAt);
    });

    it('перенос в другой блог меняет blogId и blogName', async () => {
      const other = await blogs.createAndGet(makeBlogDto(2));

      await posts
        .update(post.id, { ...updateDto, blogId: other.id })
        .expect(204);

      const updated = await posts.getByIdAndGet(post.id);
      expect(updated.blogId).toBe(other.id);
      expect(updated.blogName).toBe(other.name);
    });
  });

  describe('401 — Basic Auth', () => {
    it('без заголовка Authorization', async () => {
      await posts.update(post.id, updateDto, null).expect(401);
    });

    it('с неверными credentials', async () => {
      await posts.update(post.id, updateDto, INVALID_BASIC_AUTH).expect(401);
    });

    it('не изменяет пост при 401', async () => {
      await posts.update(post.id, updateDto, null).expect(401);

      expect(await posts.getByIdAndGet(post.id)).toEqual(post);
    });
  });

  describe('404', () => {
    it('несуществующий пост', async () => {
      await posts.update(nonExistingObjectId(), updateDto).expect(404);
    });

    it('id некорректного формата — 404, а не 500', async () => {
      await posts.update('not-an-object-id', updateDto).expect(404);
    });
  });

  describe('400 — валидация', () => {
    it.each([
      ['title', { title: repeat('t', POST_CONSTRAINTS.title.max + 1) }],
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
      ['content', { content: repeat('c', POST_CONSTRAINTS.content.max + 1) }],
      ['blogId', { blogId: nonExistingObjectId() }],
      ['blogId', { blogId: 'not-an-object-id' }],
    ])('невалидное поле %s', async (field, override) => {
      const response = await posts
        .update(post.id, { ...updateDto, ...override })
        .expect(400);

      expectErrorsForFields(response.body, [field]);
    });

    it('пустое тело — ошибки по всем полям', async () => {
      const response = await posts.update(post.id, {}).expect(400);

      expectErrorsForFields(response.body, [
        'title',
        'shortDescription',
        'content',
        'blogId',
      ]);
    });

    it('не изменяет пост при 400', async () => {
      await posts.update(post.id, { ...updateDto, title: '' }).expect(400);

      expect(await posts.getByIdAndGet(post.id)).toEqual(post);
    });
  });
});
