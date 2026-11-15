import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { UserViewDto } from '../../api/view-dto/user.view-dto.js';
import { UsersQueryRepository } from '../../infrastucture/query/users.query-repository.js';

export class GetUserByIdQuery extends Query<UserViewDto> {
  constructor(public userId: string) {
    super();
  }
}

@QueryHandler(GetUserByIdQuery)
export class GetUserByIdQueryHandler
  implements IQueryHandler<GetUserByIdQuery>
{
  constructor(protected readonly usersQueryRepository: UsersQueryRepository) {}
  async execute(query: GetUserByIdQuery): Promise<UserViewDto> {
    return await this.usersQueryRepository.findById(query.userId);
  }
}
