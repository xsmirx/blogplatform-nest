import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { CreateUserInputDto } from './input-dto/create-user.input-dto.js';
import { RegistrationConfirmationInputDto } from './input-dto/registration-confirmation.input-dto.js';
import { RegistrationEmailResendingInputDto } from './input-dto/registration-email-resending.input-dto.js';
import { PasswordRecoveryInputDto } from './input-dto/password-recovery.input-dto.js';
import { NewPasswordInputDto } from './input-dto/new-password.input-dto.js';
import { LocalAuthGuard } from '../guargs/local/local-auth.guard.js';
import { ExtractUserFromRequest } from '../decorators/extract-user-from-request.decorator.js';
import { UserContextDto } from '../guargs/dto/user-context.dto.js';
import { LoginViewDto } from './view-dto/login.view-dto.js';
import { JwtAuthGuard } from '../guargs/bearer/jwt-auth.guard.js';
import { ThrottlerGuard } from '@nestjs/throttler';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { LoginUserCommand } from '../application/usecases/login-user.usecase.js';
import { type Response } from 'express';
import { GetMeQuery } from '../application/queries/get-me.query.js';
import { RegisterUserCommand } from '../application/usecases/register-user.usecase.js';
import { RecoverPasswordCommand } from '../application/usecases/recover-password.usecase.js';
import { SetNewPasswordCommand } from '../application/usecases/set-new-password.usecase.js';
import { ConfirmRegistrationCommand } from '../application/usecases/confirm-registration.usecase.js';
import { ResendRegistrationEmailCommand } from '../application/usecases/resend-registration-email.usecase.js';

@Controller('auth')
export class AuthController {
  constructor(
    protected readonly queryBus: QueryBus,
    protected readonly commandBus: CommandBus,
  ) {}

  @Post('login')
  @UseGuards(LocalAuthGuard)
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.OK)
  async login(
    @ExtractUserFromRequest() user: UserContextDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<LoginViewDto> {
    const { accessToken, refreshToken } = await this.commandBus.execute(
      new LoginUserCommand({ userId: user.id }),
    );

    res.cookie('refreshToken', refreshToken.token, {
      httpOnly: true,
      secure: true,
      expires: refreshToken.expiresAt,
      sameSite: 'lax',
    });

    return { accessToken };
  }

  @Post('password-recovery')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async passwordRecovery(@Body() body: PasswordRecoveryInputDto) {
    await this.commandBus.execute(
      new RecoverPasswordCommand({ email: body.email }),
    );
  }

  @Post('new-password')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async newPassword(@Body() body: NewPasswordInputDto) {
    await this.commandBus.execute(
      new SetNewPasswordCommand({
        newPassword: body.newPassword,
        recoveryCode: body.recoveryCode,
      }),
    );
  }

  @Post('registration-confirmation')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async registrationConfirmation(
    @Body() body: RegistrationConfirmationInputDto,
  ) {
    await this.commandBus.execute(
      new ConfirmRegistrationCommand({ code: body.code }),
    );
  }

  @Post('registration')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async registration(@Body() body: CreateUserInputDto) {
    await this.commandBus.execute(
      new RegisterUserCommand({
        login: body.login,
        email: body.email,
        password: body.password,
      }),
    );
  }

  @Post('registration-email-resending')
  @UseGuards(ThrottlerGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async registrationEmailResending(
    @Body() body: RegistrationEmailResendingInputDto,
  ) {
    await this.commandBus.execute(
      new ResendRegistrationEmailCommand({ email: body.email }),
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@ExtractUserFromRequest() user: UserContextDto) {
    return await this.queryBus.execute(new GetMeQuery(user.id));
  }
}
