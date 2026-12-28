import { Controller, Get, Param } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { GetCommentByIdQuery } from '../../application/queries/get-comment-by-id.query.js';
import { ObjectIdValidationPipe } from '../../../../core/pipes/object-id-validation-pipe.service.js';

@Controller('comments')
export class CommentsController {
  constructor(protected readonly queryBus: QueryBus) {}

  @Get(':id')
  async getComment(@Param('id', ObjectIdValidationPipe) id: string) {
    return await this.queryBus.execute(new GetCommentByIdQuery(id));
  }
}
