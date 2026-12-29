import { Module } from '@nestjs/common';
import { BlogsController } from './api/blog/blogs.controller.js';
import { BlogsQueryRepository } from './infrastucture/query/blogs.query-repository.js';
import { BlogsRepository } from './infrastucture/blogs.repository.js';
import { MongooseModule } from '@nestjs/mongoose';
import { Blog, BlogSchema } from './domain/blog.model.js';
import { PostsController } from './api/posts/posts.controller.js';
import { PostsQueryRepository } from './infrastucture/query/posts.query-repository.js';
import { PostsRepository } from './infrastucture/posts.repository.js';
import { BlogsPostsController } from './api/blogs-posts.controller.js';
import { Post, PostSchema } from './domain/post.model.js';
import { CommentsController } from './api/comments/comments.controller.js';
import { PostsCommentsController } from './api/posts-comments.controller.js';
import { Comment, CommentSchema } from './domain/comment.model.js';
import { CommentsQueryRepository } from './infrastucture/query/comments.query-repository.js';
import { GetAllBlogsQueryHandler } from './application/queries/get-all-blogs.query.js';
import { GetBlogByIdQueryHandler } from './application/queries/get-blog-by-id.query.js';
import { CreateBlogUseCase } from './application/usecases/create-blog.usecase.js';
import { UpdateBlogUseCase } from './application/usecases/update-blog.usecase.js';
import { DeleteBlogUseCase } from './application/usecases/delete-blog.usecase.js';
import { GetAllPostsQueryHandler } from './application/queries/get-all-posts.query.js';
import { GetPostByIdQueryHandler } from './application/queries/get-post-by-id.query.js';
import { CreatePostUseCase } from './application/usecases/create-post.usecase.js';
import { UpdatePostUseCase } from './application/usecases/update-post.usecase.js';
import { DeletePostUseCase } from './application/usecases/delete-post.usecase.js';
import { UsersAccountModule } from '../users-account/users-account.module.js';
import { CommentsRepository } from './infrastucture/comments.repository.js';
import { GetAllCommentsQueryHandler } from './application/queries/get-all-comments.query.js';
import { CreateCommentUseCase } from './application/usecases/create-comment.usecase.js';
import { GetCommentByIdQueryHandler } from './application/queries/get-comment-by-id.query.js';
import { UpdateCommentUseCase } from './application/usecases/update-comment.usecase.js';
import { DeleteCommentUseCase } from './application/usecases/delete-comment.usecase.js';
import { Like, LikeSchema } from './domain/like.model.js';
import { LikesRepository } from './infrastucture/likes.repository.js';
import { CommentsLikeStatusController } from './api/comment-like-status.controller.js';
import { UpdateLikeStatusToCommentUseCase } from './application/usecases/update-like-status-to-comment.usecase.js';
import { PostsLikeStatusController } from './api/post-like-status.controller.js';
import { UpdateLikeStatusToPostUseCase } from './application/usecases/update-like-status-to-post.usecase.js';

@Module({
  imports: [
    UsersAccountModule,
    MongooseModule.forFeature([{ name: Blog.name, schema: BlogSchema }]),
    MongooseModule.forFeature([{ name: Post.name, schema: PostSchema }]),
    MongooseModule.forFeature([{ name: Comment.name, schema: CommentSchema }]),
    MongooseModule.forFeature([{ name: Like.name, schema: LikeSchema }]),
  ],
  controllers: [
    BlogsController,
    PostsController,
    BlogsPostsController,
    CommentsController,
    PostsCommentsController,
    CommentsLikeStatusController,
    PostsLikeStatusController,
  ],
  providers: [
    BlogsQueryRepository,
    BlogsRepository,
    PostsQueryRepository,
    PostsRepository,
    CommentsQueryRepository,
    CommentsRepository,
    LikesRepository,

    GetAllBlogsQueryHandler,
    GetBlogByIdQueryHandler,
    GetAllPostsQueryHandler,
    GetPostByIdQueryHandler,
    GetAllCommentsQueryHandler,
    GetCommentByIdQueryHandler,

    CreateBlogUseCase,
    UpdateBlogUseCase,
    DeleteBlogUseCase,
    CreatePostUseCase,
    UpdatePostUseCase,
    DeletePostUseCase,
    CreateCommentUseCase,
    UpdateCommentUseCase,
    DeleteCommentUseCase,
    UpdateLikeStatusToCommentUseCase,
    UpdateLikeStatusToPostUseCase,
  ],
})
export class BlogersPlatformModule {}
