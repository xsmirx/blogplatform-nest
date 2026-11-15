import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { UserRegisteredEvent } from '../../../users-account/application/events/user-registered.event.js';
import { RegistrationEmailResendRequestedEvent } from '../../../users-account/application/events/registration-email-resend-requested.event.js';
import { EmailService } from '../../infrastucture/email.service.js';

type RegistrationEmailEvent =
  | UserRegisteredEvent
  | RegistrationEmailResendRequestedEvent;

@EventsHandler(UserRegisteredEvent, RegistrationEmailResendRequestedEvent)
export class SendRegistrationEmailEventHandler implements IEventHandler<RegistrationEmailEvent> {
  constructor(protected readonly emailService: EmailService) {}

  async handle(event: RegistrationEmailEvent): Promise<void> {
    await this.emailService.sendRegistrationConfirmation(
      event.dto.email,
      event.dto.confirmationCode,
    );
  }
}
