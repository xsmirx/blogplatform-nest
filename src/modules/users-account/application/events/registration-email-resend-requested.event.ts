export type RegistrationEmailResendRequestedEventDto = {
  userId: string;
  email: string;
  confirmationCode: string;
};

export class RegistrationEmailResendRequestedEvent {
  constructor(public readonly dto: RegistrationEmailResendRequestedEventDto) {}
}
