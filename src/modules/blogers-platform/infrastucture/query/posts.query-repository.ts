import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Post, type PostModel } from '../../domain/post.model.js';
import { GetPostListQueryParams } from '../../api/posts/input-dto/post-list.input-dto.js';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';
import { PostViewDTO } from '../../api/posts/view-dto/post.view-dto.js';
import { Blog, type BlogModel } from '../../domain/blog.model.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';
import { Like, type LikeModel } from '../../domain/like.model.js';

@Injectable()
export class PostsQueryRepository {
  constructor(
    @InjectModel(Post.name) protected readonly PostModel: PostModel,
    @InjectModel(Blog.name) protected readonly BlogModel: BlogModel,
    @InjectModel(Like.name) protected readonly LikeModel: LikeModel,
  ) {}

  public async getAll(
    query: GetPostListQueryParams,
    userId?: string,
  ): Promise<PaginatedViewDto<PostViewDTO[]>> {
    if (query.blogId) {
      const blog = await this.BlogModel.findById(query.blogId);
      if (!blog)
        throw new DomainException({
          code: DomainExceptionCode.NotFound,
          message: 'Blog not found',
        });
    }

    const queryDocument = this.PostModel.find();

    if (query.blogId) {
      queryDocument.where('blogId').equals(query.blogId);
    }

    const filter = queryDocument.getFilter();

    const posts = await queryDocument
      .sort({
        [query.sortBy]: query.sortDirection,
      })
      .skip(query.calculateSkip())
      .limit(query.pageSize);

    const totalCount = await this.PostModel.countDocuments(filter);

    let statuses: Map<string, 'None' | 'Like' | 'Dislike'> = new Map();

    if (userId !== undefined) {
      const likes = await this.LikeModel.find({
        userId,
        parentId: { $in: posts.map((post) => post.id) },
      });
      statuses = new Map(
        likes.map((like) => [like.parentId.toString(), like.status]),
      );
    }

    const items = posts.map((post) =>
      PostViewDTO.mapToView(post, statuses.get(post.id) || 'None'),
    );

    return PaginatedViewDto.mapToView({
      items,
      totalCount,
      page: query.pageNumber,
      size: query.pageSize,
    });
  }

  public async get(id: string, userId?: string): Promise<PostViewDTO> {
    const post = await this.PostModel.findById(id);
    if (!post)
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });

    const like =
      userId !== undefined
        ? await this.LikeModel.findOne({
            userId,
            parentId: id,
          })
        : null;

    return PostViewDTO.mapToView(post, like?.status || 'None');
  }
}
