import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { UserViewDto } from '../../api/view-dto/user.view-dto.js';
import { UsersQueryRepository } from '../../infrastucture/query/users.query-repository.js';
import { GetUserListQueryParams } from '../../api/input-dto/user-list.intut-dto.js';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';

export class GetAllUsersQuery extends Query<PaginatedViewDto<UserViewDto[]>> {
  constructor(public queryParams: GetUserListQueryParams) {
    super();
  }
}

@QueryHandler(GetAllUsersQuery)
export class GetAllUsersQueryHandler
  implements IQueryHandler<GetAllUsersQuery>
{
  constructor(protected readonly usersQueryRepository: UsersQueryRepository) {}
  async execute(
    query: GetAllUsersQuery,
  ): Promise<PaginatedViewDto<UserViewDto[]>> {
    return await this.usersQueryRepository.findAll(query.queryParams);
  }
}
