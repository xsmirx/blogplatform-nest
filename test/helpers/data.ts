/** Модели запросов/ответов из h15.json, продублированные для тестов. */

export type UserInputModel = {
  login: string;
  password: string;
  email: string;
};

export type UserViewModel = {
  id: string;
  login: string;
  email: string;
  createdAt: string;
};

export type MeViewModel = {
  userId: string;
  login: string;
  email: string;
};

export type LoginSuccessViewModel = {
  accessToken: string;
};

export type FieldError = {
  message: string;
  field: string;
};

export type APIErrorResult = {
  errorsMessages: FieldError[];
};

export type Paginator<T> = {
  pagesCount: number;
  page: number;
  pageSize: number;
  totalCount: number;
  items: T[];
};

// ---------- Blogs ----------

export type BlogInputModel = {
  name: string;
  description: string;
  websiteUrl: string;
};

export type BlogViewModel = {
  id: string;
  name: string;
  description: string;
  websiteUrl: string;
  createdAt: string;
  isMembership: boolean;
};

// ---------- Posts ----------

export type BlogPostInputModel = {
  title: string;
  shortDescription: string;
  content: string;
};

export type PostInputModel = BlogPostInputModel & {
  blogId: string;
};

export type LikeStatus = 'None' | 'Like' | 'Dislike';

export type LikeInputModel = {
  likeStatus: LikeStatus;
};

export type LikeDetailsViewModel = {
  addedAt: string;
  userId: string;
  login: string;
};

export type ExtendedLikesInfoViewModel = {
  likesCount: number;
  dislikesCount: number;
  myStatus: LikeStatus;
  newestLikes: LikeDetailsViewModel[];
};

export type PostViewModel = {
  id: string;
  title: string;
  shortDescription: string;
  content: string;
  blogId: string;
  blogName: string;
  createdAt: string;
  extendedLikesInfo: ExtendedLikesInfoViewModel;
};

// ---------- Comments ----------

export type CommentInputModel = {
  content: string;
};

export type LikesInfoViewModel = {
  likesCount: number;
  dislikesCount: number;
  myStatus: LikeStatus;
};

export type CommentViewModel = {
  id: string;
  content: string;
  commentatorInfo: { userId: string; userLogin: string };
  createdAt: string;
  likesInfo: LikesInfoViewModel;
};

/** Валидный BlogInputModel (name ≤ 15, websiteUrl по паттерну swagger). */
export function makeBlogDto(
  index: number,
  overrides: Partial<BlogInputModel> = {},
): BlogInputModel {
  return {
    name: `blog${index}`,
    description: `description of blog ${index}`,
    websiteUrl: `https://blog${index}.example.com`,
    ...overrides,
  };
}

/** Валидный BlogPostInputModel (title ≤ 30). */
export function makeBlogPostDto(
  index: number,
  overrides: Partial<BlogPostInputModel> = {},
): BlogPostInputModel {
  return {
    title: `post${index}`,
    shortDescription: `short description ${index}`,
    content: `content of post ${index}`,
    ...overrides,
  };
}

export function makePostDto(
  index: number,
  blogId: string,
  overrides: Partial<PostInputModel> = {},
): PostInputModel {
  return { ...makeBlogPostDto(index), blogId, ...overrides };
}

/** Валидный CommentInputModel (content 20..300). */
export function makeCommentDto(
  index: number,
  overrides: Partial<CommentInputModel> = {},
): CommentInputModel {
  return {
    content: `this is comment number ${index}`,
    ...overrides,
  };
}

/**
 * Детерминированный генератор валидного UserInputModel.
 * login укладывается в 3..10 символов и в паттерн ^[a-zA-Z0-9_-]*$.
 */
export function makeUserDto(
  index: number,
  overrides: Partial<UserInputModel> = {},
): UserInputModel {
  return {
    login: `user${index}`,
    password: `password${index}`,
    email: `user${index}@example.com`,
    ...overrides,
  };
}

/** Строка заданной длины из допустимых для login символов. */
export function repeat(char: string, length: number): string {
  return char.repeat(length);
}

/** Случайный несуществующий, но валидный по форме ObjectId. */
export function nonExistingObjectId(): string {
  return '000000000000000000000001';
}

/** Пауза между созданием сущностей, чтобы createdAt гарантированно различался. */
export function tick(ms = 5): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Случайный несуществующий, но валидный по форме uuid-код. */
export function nonExistingUuid(): string {
  return '11111111-2222-3333-4444-555555555555';
}
