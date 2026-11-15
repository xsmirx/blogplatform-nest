import { Injectable, PipeTransform } from '@nestjs/common';
import { isObjectIdOrHexString } from 'mongoose';
import { DomainException } from '../exceptions/domain-exception.js';
import { DomainExceptionCode } from '../exceptions/domain-exception-codes.js';

@Injectable()
export class ObjectIdValidationPipe implements PipeTransform {
  transform(value: any): string {
    if (!isObjectIdOrHexString(value)) {
      throw new DomainException({
        code: DomainExceptionCode.NotFound,
        message: `Invalid ObjectId: ${value}`,
      });
    }
    return value;
  }
}
