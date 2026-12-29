import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose, {
  HydratedDocument,
  Model,
  Types,
  WithTimestamps,
} from 'mongoose';

export type LikeStatus = 'None' | 'Like' | 'Dislike';

@Schema({ timestamps: true })
export class Like {
  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  parentId: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['None', 'Like', 'Dislike'],
    default: 'None',
  })
  status: LikeStatus;

  static createInstance({
    userId,
    parentId,
    status,
  }: {
    userId: string;
    parentId: string;
    status: LikeStatus;
  }) {
    const like = new this();
    like.userId = new Types.ObjectId(userId);
    like.parentId = new Types.ObjectId(parentId);
    like.status = status;

    return like as LikeDocument;
  }
}

export type LikeDocument = HydratedDocument<WithTimestamps<Like>>;
export type LikeModel = Model<LikeDocument> & typeof Like;

export const LikeSchema = SchemaFactory.createForClass(Like);
LikeSchema.loadClass(Like);
LikeSchema.index({ userId: 1, parentId: 1 }, { unique: true });
