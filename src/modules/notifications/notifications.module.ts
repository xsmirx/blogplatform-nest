import { MailerModule } from '@nestjs-modules/mailer';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SendRegistrationEmailEventHandler } from './application/event-handlers/send-registration-email.event-handler.js';
import { SendPasswordRecoveryEmailEventHandler } from './application/event-handlers/send-password-recovery-email.event-handler.js';
import { EmailService } from './infrastucture/email.service.js';

@Module({
  imports: [
    MailerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        transport: {
          service: 'gmail',
          auth: {
            user: configService.get<string>('EMAIL_ADDRESS'),
            pass: configService.get<string>('GOOGLE_APP_PASSWORD'),
          },
        },
        defaults: {
          from: `Blogplatform <${configService.get<string>('EMAIL_ADDRESS')}>`,
        },
      }),
    }),
  ],
  controllers: [],
  providers: [
    EmailService,
    SendRegistrationEmailEventHandler,
    SendPasswordRecoveryEmailEventHandler,
  ],
  exports: [EmailService],
})
export class NotificationsModule {}
