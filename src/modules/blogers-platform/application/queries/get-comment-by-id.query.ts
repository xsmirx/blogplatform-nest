import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { CommentViewDTO } from '../../api/comments/view-dto/comment.view-dto.js';
import { CommentsQueryRepository } from '../../infrastucture/query/comments.query-repository.js';

export class GetCommentByIdQuery extends Query<CommentViewDTO> {
  constructor(
    public commentId: string,
    public userId?: string,
  ) {
    super();
  }
}

@QueryHandler(GetCommentByIdQuery)
export class GetCommentByIdQueryHandler implements IQueryHandler<GetCommentByIdQuery> {
  constructor(
    protected readonly commentQueryRepository: CommentsQueryRepository,
  ) {}
  async execute(query: GetCommentByIdQuery): Promise<CommentViewDTO> {
    return await this.commentQueryRepository.get(query.commentId, query.userId);
  }
}
