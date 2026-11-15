export type UserRegisteredEventDto = {
  userId: string;
  email: string;
  confirmationCode: string;
};

export class UserRegisteredEvent {
  constructor(public readonly dto: UserRegisteredEventDto) {}
}
