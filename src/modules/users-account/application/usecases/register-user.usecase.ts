import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { User, type UserModel } from '../../domain/user.entity.js';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { BcryptAdapter } from '../../infrastucture/bcrypt.adapter.js';
import { ConfirmationCodeGenerator } from '../confirmation-code.generator.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';
import { InjectModel } from '@nestjs/mongoose';
import { UsersFactory } from '../users.factory.js';

export type RegisterUserCommandDto = {
  login: string;
  password: string;
  email: string;
};

export class RegisterUserCommand extends Command<void> {
  constructor(public dto: RegisterUserCommandDto) {
    super();
  }
}

@CommandHandler(RegisterUserCommand)
export class RegisterUserUseCase implements ICommandHandler<RegisterUserCommand> {
  constructor(
    protected readonly usersFactory: UsersFactory,
    protected readonly usersRepository: UsersRepository,
  ) {}

  async execute(command: RegisterUserCommand): Promise<void> {
    const { user, confirmationCode } =
      await this.usersFactory.createUnconfirmedFromInput({
        login: command.dto.login,
        email: command.dto.email,
        password: command.dto.password,
      });

    await this.usersRepository.save(user);
  }
}
