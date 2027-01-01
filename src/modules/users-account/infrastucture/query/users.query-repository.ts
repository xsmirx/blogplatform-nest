import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { User, type UserModel } from '../../domain/user.entity.js';
import { GetUserListQueryParams } from '../../api/input-dto/user-list.intut-dto.js';
import { PaginatedViewDto } from '../../../../core/dto/base.paginated.view-dto.js';
import { UserViewDto } from '../../api/view-dto/user.view-dto.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

@Injectable()
export class UsersQueryRepository {
  constructor(
    @InjectModel(User.name) protected readonly UserModel: UserModel,
  ) {}

  public async findAll(
    query: GetUserListQueryParams,
  ): Promise<PaginatedViewDto<UserViewDto[]>> {
    const queryDocument = this.UserModel.find({ deleted: false });
    if (query.searchLoginTerm) {
      queryDocument.or([
        this.UserModel.where('login')
          .regex(new RegExp(RegExp.escape(query.searchLoginTerm), 'i'))
          .getFilter(),
      ]);
    }
    if (query.searchEmailTerm) {
      queryDocument.or([
        this.UserModel.where('email')
          .regex(new RegExp(RegExp.escape(query.searchEmailTerm), 'i'))
          .getFilter(),
      ]);
    }
    const filter = queryDocument.getFilter();

    const users = await queryDocument
      .sort({ [query.sortBy]: query.sortDirection })
      .skip(query.calculateSkip())
      .limit(query.pageSize);

    const totalCount = await this.UserModel.countDocuments(filter);

    const items = users.map((user) => UserViewDto.mapToView(user));

    return PaginatedViewDto.mapToView({
      items,
      totalCount,
      page: query.pageNumber,
      size: query.pageSize,
    });
  }

  public async findById(id: string): Promise<UserViewDto> {
    const user = await this.UserModel.findOne({ _id: id, deleted: false });
    if (!user)
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: 'User not found',
      });

    return UserViewDto.mapToView(user);
  }
}
