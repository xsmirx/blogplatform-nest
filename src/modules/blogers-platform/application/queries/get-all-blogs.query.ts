import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';
import { BlogViewDTO } from '../../api/blog/view-dto/blog.view-dto.js';
import { GetBlogListQueryParams } from '../../api/blog/input-dto/blog-list.input-dto.js';
import { BlogsQueryRepository } from '../../infrastucture/query/blogs.query-repository.js';

export class GetAllBlogsQuery extends Query<PaginatedViewDto<BlogViewDTO[]>> {
  constructor(public queryParams: GetBlogListQueryParams) {
    super();
  }
}

@QueryHandler(GetAllBlogsQuery)
export class GetAllBlogsQueryHandler
  implements IQueryHandler<GetAllBlogsQuery>
{
  constructor(protected readonly blogsQueryRepository: BlogsQueryRepository) {}
  async execute(
    query: GetAllBlogsQuery,
  ): Promise<PaginatedViewDto<BlogViewDTO[]>> {
    return await this.blogsQueryRepository.getAll(query.queryParams);
  }
}
