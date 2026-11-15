import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Observable } from 'rxjs';
import { Request } from 'express';
import { DomainException } from '../../exceptions/domain-exception.js';
import { DomainExceptionCode } from '../../exceptions/domain-exception-codes.js';

@Injectable()
export class BasicAuthGuard implements CanActivate {
  constructor(protected readonly configService: ConfigService) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Basic ')) {
      throw new DomainException({
        code: DomainExceptionCode.Unauthorized,
        message: 'Unauthorized',
      });
    }

    const base64Credentials = authHeader.split(' ')[1];
    const credentials = Buffer.from(base64Credentials, 'base64').toString();
    const [username, password] = credentials.split(':');

    const validUserName = this.configService.get('BASIC_AUTH_USERNAME');
    const validPassword = this.configService.get('BASIC_AUTH_PASSWORD');

    if (!(username === validUserName && password === validPassword)) {
      throw new DomainException({
        code: DomainExceptionCode.Unauthorized,
        message: 'Unauthorized',
      });
    }

    return true;
  }
}
