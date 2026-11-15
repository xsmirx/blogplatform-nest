import {
  Command,
  CommandHandler,
  EventBus,
  ICommandHandler,
} from '@nestjs/cqrs';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { UsersFactory } from '../factories/users.factory.js';
import { UserRegisteredEvent } from '../events/user-registered.event.js';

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
    protected readonly eventBus: EventBus,
  ) {}

  async execute(command: RegisterUserCommand): Promise<void> {
    const { user, confirmationCode } =
      await this.usersFactory.createUnconfirmedFromInput({
        login: command.dto.login,
        email: command.dto.email,
        password: command.dto.password,
      });

    await this.usersRepository.save(user);

    this.eventBus.publish(
      new UserRegisteredEvent({
        userId: user.id,
        email: user.email,
        confirmationCode,
      }),
    );
  }
}
