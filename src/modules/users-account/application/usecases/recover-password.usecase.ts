import {
  Command,
  CommandHandler,
  EventBus,
  ICommandHandler,
} from '@nestjs/cqrs';
import { InjectModel } from '@nestjs/mongoose';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { PasswordRecoveryRepository } from '../../infrastucture/password-recovery.repository.js';
import {
  PasswordRecovery,
  type PasswordRecoveryModel,
} from '../../domain/password-recovery.entity.js';
import { ConfirmationCodeGenerator } from '../confirmation-code.generator.js';
import { PasswordRecoveryRequestedEvent } from '../events/password-recovery-requested.event.js';

export type RecoverPasswordCommandDto = {
  email: string;
};

export class RecoverPasswordCommand extends Command<void> {
  constructor(public dto: RecoverPasswordCommandDto) {
    super();
  }
}

@CommandHandler(RecoverPasswordCommand)
export class RecoverPasswordUseCase implements ICommandHandler<RecoverPasswordCommand> {
  constructor(
    @InjectModel(PasswordRecovery.name)
    protected readonly passwordRecoveryModel: PasswordRecoveryModel,
    protected readonly passwordRecoveryRepository: PasswordRecoveryRepository,
    protected readonly usersRepository: UsersRepository,
    protected readonly codeGenerator: ConfirmationCodeGenerator,
    protected readonly eventBus: EventBus,
  ) {}

  async execute(command: RecoverPasswordCommand): Promise<void> {
    const user = await this.usersRepository.findByEmail(command.dto.email);
    if (!user) return;

    await this.passwordRecoveryRepository.deleteAllByUserId(user.id);

    const { code, codeHash, expirationDate } =
      this.codeGenerator.generatePasswordRecoveryCode();

    const recovery = this.passwordRecoveryModel.createInstance({
      userId: user.id,
      codeHash,
      expirationDate,
    });

    await this.passwordRecoveryRepository.save(recovery);

    this.eventBus.publish(
      new PasswordRecoveryRequestedEvent({
        userId: user.id,
        email: user.email,
        recoveryCode: code,
      }),
    );
  }
}
