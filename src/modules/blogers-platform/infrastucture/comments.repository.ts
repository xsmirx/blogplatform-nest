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

  public async findById(id: string) {
    return await this.commentModel.findById(id);
  }

  public async delete(id: string) {
    return await this.commentModel.findByIdAndDelete(id);
  }

  public async save(comment: CommentDocument) {
    await comment.save();
  }
}
