import {
  Command,
  CommandHandler,
  EventBus,
  ICommandHandler,
} from '@nestjs/cqrs';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { ConfirmationCodeGenerator } from '../confirmation-code.generator.js';
import { RegistrationEmailResendRequestedEvent } from '../events/registration-email-resend-requested.event.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type ResendRegistrationEmailCommandDto = {
  email: string;
};

export class ResendRegistrationEmailCommand extends Command<void> {
  constructor(public dto: ResendRegistrationEmailCommandDto) {
    super();
  }
}

@CommandHandler(ResendRegistrationEmailCommand)
export class ResendRegistrationEmailUseCase implements ICommandHandler<ResendRegistrationEmailCommand> {
  constructor(
    protected readonly usersRepository: UsersRepository,
    protected readonly codeGenerator: ConfirmationCodeGenerator,
    protected readonly eventBus: EventBus,
  ) {}

  async execute(command: ResendRegistrationEmailCommand): Promise<void> {
    const user = await this.usersRepository.findByEmail(command.dto.email);
    if (!user)
      throw new DomainException({
        code: DomainExceptionCode.ValidationError,
        message: 'Validation failed',
        extensions: [{ key: 'email', message: 'User with email not found' }],
      });
    if (user.emailConfirmation.isConfirmed)
      throw new DomainException({
        code: DomainExceptionCode.ValidationError,
        message: 'Validation failed',
        extensions: [{ key: 'email', message: 'Email already confirmed' }],
      });

    const { confirmationCode, expirationDate } =
      this.codeGenerator.generateEmailConfirmationCode();
    user.setConfirmationCode(confirmationCode, expirationDate);

    await this.usersRepository.save(user);

    this.eventBus.publish(
      new RegistrationEmailResendRequestedEvent({
        userId: user.id,
        email: user.email,
        confirmationCode,
      }),
    );
  }
}
