import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UsersRepository } from '../../infrastucture/users.repository.js';
import { PasswordRecoveryRepository } from '../../infrastucture/password-recovery.repository.js';
import { BcryptAdapter } from '../../infrastucture/bcrypt.adapter.js';
import { ConfirmationCodeGenerator } from '../confirmation-code.generator.js';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../../../core/exceptions/domain-exception-codes.js';

export type SetNewPasswordCommandDto = {
  newPassword: string;
  recoveryCode: string;
};

export class SetNewPasswordCommand extends Command<void> {
  constructor(public dto: SetNewPasswordCommandDto) {
    super();
  }
}

@CommandHandler(SetNewPasswordCommand)
export class SetNewPasswordUseCase implements ICommandHandler<SetNewPasswordCommand> {
  constructor(
    protected readonly passwordRecoveryRepository: PasswordRecoveryRepository,
    protected readonly usersRepository: UsersRepository,
    protected readonly bcryptAdapter: BcryptAdapter,
    protected readonly codeGenerator: ConfirmationCodeGenerator,
  ) {}

  async execute(command: SetNewPasswordCommand): Promise<void> {
    const codeHash = this.codeGenerator.hashCode(command.dto.recoveryCode);

    const recovery =
      await this.passwordRecoveryRepository.findByRecoveryCodeHashAndDelete(
        codeHash,
      );
    if (!recovery) throw this.invalidRecoveryCodeException();

    const user = await this.usersRepository.findById(
      recovery.userId.toString(),
    );
    if (!user) throw this.invalidRecoveryCodeException();

    const passwordHash = await this.bcryptAdapter.generateHash(
      command.dto.newPassword,
    );
    user.setPasswordHash(passwordHash);

    await this.usersRepository.save(user);
    await this.passwordRecoveryRepository.deleteAllByUserId(user.id);
  }

  private invalidRecoveryCodeException() {
    return new DomainException({
      code: DomainExceptionCode.ValidationError,
      message: 'Validation failed',
      extensions: [
        {
          key: 'recoveryCode',
          message: 'recoveryCode is incorrect or expired',
        },
      ],
    });
  }
}
