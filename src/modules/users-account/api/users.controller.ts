import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CreateUserInputDto } from './input-dto/create-user.input-dto.js';
import { GetUserListQueryParams } from './input-dto/user-list.intut-dto.js';
import { BasicAuthGuard } from '../../../core/guards/basic/basic-auth.guard.js';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateUserCommand } from '../application/usecases/create-user.usecase.js';
import { GetUserByIdQuery } from '../application/queries/get-user-by-id.query.js';
import { GetAllUsersQuery } from '../application/queries/get-all-users.query.js';
import { DeleteUserCommand } from '../application/usecases/delete-user.usecase.js';

@Controller('users')
@UseGuards(BasicAuthGuard)
export class UsersController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Get()
  public async getAllUsers(@Query() query: GetUserListQueryParams) {
    return await this.queryBus.execute(new GetAllUsersQuery(query));
  }

  @Post()
  public async createUser(@Body() body: CreateUserInputDto) {
    const { id } = await this.commandBus.execute(
      new CreateUserCommand({
        login: body.login,
        email: body.email,
        password: body.password,
      }),
    );
    return await this.queryBus.execute(new GetUserByIdQuery(id));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  public async deleteUser(@Param('id') id: string) {
    await this.commandBus.execute(new DeleteUserCommand({ userId: id }));
  }
}
