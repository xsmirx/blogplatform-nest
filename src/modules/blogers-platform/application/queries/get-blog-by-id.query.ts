import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { BlogViewDTO } from '../../api/blog/view-dto/blog.view-dto.js';
import { BlogsQueryRepository } from '../../infrastucture/query/blogs.query-repository.js';

export class GetBlogByIdQuery extends Query<BlogViewDTO> {
  constructor(public blogId: string) {
    super();
  }
}

@QueryHandler(GetBlogByIdQuery)
export class GetBlogByIdQueryHandler
  implements IQueryHandler<GetBlogByIdQuery>
{
  constructor(protected readonly blogsQueryRepository: BlogsQueryRepository) {}
  async execute(query: GetBlogByIdQuery): Promise<BlogViewDTO> {
    return await this.blogsQueryRepository.get(query.blogId);
  }
}
