import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';
import { Comment, type CommentModel } from '../../domain/comment.model.js';
import { CommentViewDTO } from '../../api/comments/view-dto/comment.view-dto.js';
import { GetCommentListQueryParams } from '../../api/comments/input-dto/comment-list.input-dto.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';
import { Post, type PostModel } from '../../domain/post.model.js';
import { Like, type LikeModel } from '../../domain/like.model.js';

@Injectable()
export class CommentsQueryRepository {
  constructor(
    @InjectModel(Comment.name) protected readonly CommentModel: CommentModel,
    @InjectModel(Post.name) protected readonly PostModel: PostModel,
    @InjectModel(Like.name) protected readonly LikeModel: LikeModel,
  ) {}

  public async getAll(
    query: GetCommentListQueryParams,
    userId?: string,
  ): Promise<PaginatedViewDto<CommentViewDTO[]>> {
    const post = await this.PostModel.findById(query.postId);
    if (!post) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Post not found',
      });
    }

    const queryDocument = this.CommentModel.find();

    queryDocument.where('postId').equals(query.postId);

    const filter = queryDocument.getFilter();

    const comments = await queryDocument
      .sort({
        [query.sortBy]: query.sortDirection,
      })
      .skip(query.calculateSkip())
      .limit(query.pageSize);

    const totalCount = await this.CommentModel.countDocuments(filter);

    let statuses: Map<string, 'None' | 'Like' | 'Dislike'> = new Map();

    if (userId !== undefined) {
      const likes = await this.LikeModel.find({
        userId,
        parentId: { $in: comments.map((comment) => comment.id) },
      });
      statuses = new Map(
        likes.map((like) => [like.parentId.toString(), like.status]),
      );
    }

    const items = comments.map((comment) =>
      CommentViewDTO.mapToView(
        comment,
        statuses.get(comment.id.toString()) || 'None',
      ),
    );

    return PaginatedViewDto.mapToView({
      items,
      totalCount,
      page: query.pageNumber,
      size: query.pageSize,
    });
  }

  public async get(id: string, userId?: string): Promise<CommentViewDTO> {
    const comment = await this.CommentModel.findById(id);
    if (!comment)
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'Comment not found',
      });

    const like =
      userId !== undefined
        ? await this.LikeModel.findOne({
            userId: userId,
            parentId: id,
          })
        : null;

    return CommentViewDTO.mapToView(comment, like?.status || 'None');
  }
}
