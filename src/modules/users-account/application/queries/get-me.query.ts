import { IQueryHandler, Query, QueryHandler } from '@nestjs/cqrs';
import { MeViewDto } from '../../api/view-dto/me.view-dto.js';
import { AuthQueryRepository } from '../../infrastucture/query/auth.query-repository.js';

export class GetMeQuery extends Query<MeViewDto> {
  constructor(public userId: string) {
    super();
  }
}

@QueryHandler(GetMeQuery)
export class GetMeQueryHandler implements IQueryHandler<GetMeQuery> {
  constructor(protected readonly authQueryRepository: AuthQueryRepository) {}
  async execute(query: GetMeQuery): Promise<MeViewDto> {
    return await this.authQueryRepository.me(query.userId);
  }
}
