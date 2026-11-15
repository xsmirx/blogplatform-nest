import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { UserRegisteredEvent } from '../../../users-account/application/events/user-registered.event.js';
import { EmailService } from '../../infrastucture/email.service.js';

@EventsHandler(UserRegisteredEvent)
export class SendRegistrationEmailEventHandler implements IEventHandler<UserRegisteredEvent> {
  constructor(protected readonly emailService: EmailService) {}

  async handle(event: UserRegisteredEvent): Promise<void> {
    await this.emailService.sendRegistrationConfirmation(
      event.dto.email,
      event.dto.confirmationCode,
    );
  }
}
