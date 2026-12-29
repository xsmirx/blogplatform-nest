import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';
import { CommentViewDTO } from '../../api/comments/view-dto/comment.view-dto.js';
import { GetCommentListQueryParams } from '../../api/comments/input-dto/comment-list.input-dto.js';
import { CommentsQueryRepository } from '../../infrastucture/query/comments.query-repository.js';

export class GetAllCommentsQuery extends Query<
  PaginatedViewDto<CommentViewDTO[]>
> {
  constructor(
    public queryParams: GetCommentListQueryParams,
    public userId?: string,
  ) {
    super();
  }
}

@QueryHandler(GetAllCommentsQuery)
export class GetAllCommentsQueryHandler implements IQueryHandler<GetAllCommentsQuery> {
  constructor(
    protected readonly commentsQueryRepository: CommentsQueryRepository,
  ) {}
  async execute(
    query: GetAllCommentsQuery,
  ): Promise<PaginatedViewDto<CommentViewDTO[]>> {
    return await this.commentsQueryRepository.getAll(
      query.queryParams,
      query.userId,
    );
  }
}
