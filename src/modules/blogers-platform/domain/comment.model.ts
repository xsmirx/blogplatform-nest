import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, {
  HydratedDocument,
  Model,
  Types,
  WithTimestamps,
} from 'mongoose';

@Schema({ _id: false })
export class CommentatorInfo {
  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, minLength: 3, maxLength: 20, required: true })
  userLogin: string;
}

@Schema({ _id: false })
export class LikesInfo {
  @Prop({ type: Number, default: 0 })
  likesCount: number;

  @Prop({ type: Number, default: 0 })
  dislikesCount: number;
}

@Schema({ timestamps: true })
export class Comment {
  @Prop({ type: String, minLength: 1, maxLength: 512, required: true })
  content: string;

  @Prop({ type: CommentatorInfo, required: true })
  commentatorInfo: CommentatorInfo;

  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  postId: Types.ObjectId;

  @Prop({ type: LikesInfo, required: true })
  likesInfo: LikesInfo;

  static createInstance({
    content,
    postId,
    userId,
    userLogin,
  }: {
    content: string;
    postId: string;
    userId: string;
    userLogin: string;
  }) {
    const comment = new this();
    comment.content = content;
    comment.postId = new Types.ObjectId(postId);
    comment.commentatorInfo = { userId: new Types.ObjectId(userId), userLogin };
    comment.likesInfo = { likesCount: 0, dislikesCount: 0 };

    return comment as CommentDocument;
  }

  public isOwner(userId: string): boolean {
    return this.commentatorInfo.userId.equals(userId);
  }

  public updateContent(content: string) {
    this.content = content;
  }

  public updateLikesInfo(likesCount: number, dislikesCount: number) {
    this.likesInfo.likesCount = likesCount;
    this.likesInfo.dislikesCount = dislikesCount;
  }
}

export type CommentDocument = HydratedDocument<WithTimestamps<Comment>>;
export type CommentModel = Model<CommentDocument> & typeof Comment;

export const CommentSchema = SchemaFactory.createForClass(Comment);
CommentSchema.loadClass(Comment);
