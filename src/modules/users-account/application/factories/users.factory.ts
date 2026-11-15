import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  User,
  UserDocument,
  type UserModel,
} from '../../domain/user.entity.js';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { BcryptAdapter } from '../../infrastucture/bcrypt.adapter.js';
import { ConfirmationCodeGenerator } from '../confirmation-code.generator.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type CreateUserDto = {
  login: string;
  email: string;
  password: string;
};

@Injectable()
export class UsersFactory {
  constructor(
    @InjectModel(User.name) protected readonly userModel: UserModel,
    protected readonly usersRepository: UsersRepository,
    protected readonly bcryptAdapter: BcryptAdapter,
    protected readonly codeGenerator: ConfirmationCodeGenerator,
  ) {}

  async createConfirmedFromInput(dto: CreateUserDto): Promise<UserDocument> {
    await this.ensureLoginAndEmailFree(dto.login, dto.email);
    const passwordHash = await this.bcryptAdapter.generateHash(dto.password);

    return this.userModel.createConfirmed({
      login: dto.login,
      email: dto.email,
      passwordHash,
    });
  }

  async createUnconfirmedFromInput(
    dto: CreateUserDto,
  ): Promise<{ user: UserDocument; confirmationCode: string }> {
    await this.ensureLoginAndEmailFree(dto.login, dto.email);
    const passwordHash = await this.bcryptAdapter.generateHash(dto.password);
    const { confirmationCode, expirationDate } =
      this.codeGenerator.generateEmailConfirmationCode();

    const user = this.userModel.createUnconfirmed({
      login: dto.login,
      email: dto.email,
      passwordHash,
      confirmationCode,
      expirationDate,
    });

    return { user, confirmationCode };
  }

  private async ensureLoginAndEmailFree(login: string, email: string) {
    const loginUser = await this.usersRepository.findByLogin(login);
    if (loginUser !== null)
      throw new DomainException({
        code: DomainExceptionCode.ValidationError,
        message: 'Validation failed',
        extensions: [{ key: 'login', message: 'Login is not unique' }],
      });

    const emailUser = await this.usersRepository.findByEmail(email);
    if (emailUser !== null)
      throw new DomainException({
        code: DomainExceptionCode.ValidationError,
        message: 'Validation failed',
        extensions: [{ key: 'email', message: 'Email is not unique' }],
      });
  }
}
