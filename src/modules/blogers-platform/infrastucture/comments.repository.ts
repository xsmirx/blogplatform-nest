import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  Comment,
  type CommentDocument,
  type CommentModel,
} from '../domain/comment.model.js';

@Injectable()
export class CommentsRepository {
  constructor(
    @InjectModel(Comment.name) protected readonly commentModel: CommentModel,
  ) {}

  public async save(comment: CommentDocument) {
    await comment.save();
  }
}
