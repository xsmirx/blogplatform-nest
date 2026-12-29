import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { PostViewDTO } from '../../api/posts/view-dto/post.view-dto.js';
import { PostsQueryRepository } from '../../infrastucture/query/posts.query-repository.js';

export class GetPostByIdQuery extends Query<PostViewDTO> {
  constructor(
    public postId: string,
    public userId?: string,
  ) {
    super();
  }
}

@QueryHandler(GetPostByIdQuery)
export class GetPostByIdQueryHandler implements IQueryHandler<GetPostByIdQuery> {
  constructor(protected readonly postsQueryRepository: PostsQueryRepository) {}
  async execute(query: GetPostByIdQuery): Promise<PostViewDTO> {
    return await this.postsQueryRepository.get(query.postId, query.userId);
  }
}
