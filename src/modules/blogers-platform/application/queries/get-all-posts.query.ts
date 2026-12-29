import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';
import { PostViewDTO } from '../../api/posts/view-dto/post.view-dto.js';
import { GetPostListQueryParams } from '../../api/posts/input-dto/post-list.input-dto.js';
import { PostsQueryRepository } from '../../infrastucture/query/posts.query-repository.js';

export class GetAllPostsQuery extends Query<PaginatedViewDto<PostViewDTO[]>> {
  constructor(
    public queryParams: GetPostListQueryParams,
    public userId?: string,
  ) {
    super();
  }
}

@QueryHandler(GetAllPostsQuery)
export class GetAllPostsQueryHandler implements IQueryHandler<GetAllPostsQuery> {
  constructor(protected readonly postsQueryRepository: PostsQueryRepository) {}
  async execute(
    query: GetAllPostsQuery,
  ): Promise<PaginatedViewDto<PostViewDTO[]>> {
    return await this.postsQueryRepository.getAll(
      query.queryParams,
      query.userId,
    );
  }
}
