import { Inject } from '@nestjs/common';
import { Command, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  ACCESS_TOKEN_SERVICE_INJECT_TOKEN,
  REFRESH_TOKEN_SERVICE_INJECT_TOKEN,
} from '../../constants/auth-tokens.inject-constants.js';
import { JwtService } from '@nestjs/jwt';

export type LoginUserCommandDto = {
  userId: string;
};

export type LoginUserResult = {
  accessToken: string;
  refreshToken: {
    token: string;
    issuedAt: Date;
    expiresAt: Date;
  };
};

export class LoginUserCommand extends Command<LoginUserResult> {
  constructor(public dto: LoginUserCommandDto) {
    super();
  }
}

@CommandHandler(LoginUserCommand)
export class LoginUserUseCase implements ICommandHandler<LoginUserCommand> {
  constructor(
    @Inject(ACCESS_TOKEN_SERVICE_INJECT_TOKEN)
    private accessTokenContext: JwtService,

    @Inject(REFRESH_TOKEN_SERVICE_INJECT_TOKEN)
    private refreshTokenContext: JwtService,
  ) {}

  async execute(command: LoginUserCommand): Promise<LoginUserResult> {
    const accessToken = this.accessTokenContext.sign({
      id: command.dto.userId,
    });
    const refreshToken = this.refreshTokenContext.sign({
      id: command.dto.userId,
      deviceId: 'deviceeId',
    });

    // iat/exp в JWT — в секундах, Date ждёт миллисекунды
    const { iat, exp } = this.refreshTokenContext.decode<{
      iat: number;
      exp: number;
    }>(refreshToken);

    return {
      accessToken,
      refreshToken: {
        token: refreshToken,
        issuedAt: new Date(iat * 1000),
        expiresAt: new Date(exp * 1000),
      },
    };
  }
}
