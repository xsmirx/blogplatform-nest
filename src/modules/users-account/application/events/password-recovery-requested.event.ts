export type PasswordRecoveryRequestedEventDto = {
  userId: string;
  email: string;
  recoveryCode: string;
};

export class PasswordRecoveryRequestedEvent {
  constructor(public readonly dto: PasswordRecoveryRequestedEventDto) {}
}
