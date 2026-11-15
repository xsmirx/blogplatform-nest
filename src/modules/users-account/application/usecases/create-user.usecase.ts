import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { UsersFactory } from '../factories/users.factory.js';

export type CreateUserCommandDto = {
  login: string;
  password: string;
  email: string;
};

export class CreateUserCommand extends Command<{ id: string }> {
  constructor(public dto: CreateUserCommandDto) {
    super();
  }
}

@CommandHandler(CreateUserCommand)
export class CreateUserUseCase implements ICommandHandler<CreateUserCommand> {
  constructor(
    protected readonly usersFactory: UsersFactory,
    protected readonly usersRepository: UsersRepository,
  ) {}

  async execute(command: CreateUserCommand): Promise<{ id: string }> {
    const user = await this.usersFactory.createConfirmedFromInput({
      login: command.dto.login,
      email: command.dto.email,
      password: command.dto.password,
    });

    await this.usersRepository.save(user);

    return { id: user.id };
  }
}
