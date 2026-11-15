import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { PasswordRecoveryRequestedEvent } from '../../../users-account/application/events/password-recovery-requested.event.js';
import { EmailService } from '../../infrastucture/email.service.js';

@EventsHandler(PasswordRecoveryRequestedEvent)
export class SendPasswordRecoveryEmailEventHandler implements IEventHandler<PasswordRecoveryRequestedEvent> {
  constructor(protected readonly emailService: EmailService) {}

  async handle(event: PasswordRecoveryRequestedEvent): Promise<void> {
    await this.emailService.sendPasswordRecovery(
      event.dto.email,
      event.dto.recoveryCode,
    );
  }
}
