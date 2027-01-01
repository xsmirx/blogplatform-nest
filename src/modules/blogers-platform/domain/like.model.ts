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

  @Prop({ type: String, required: true })
  userLogin: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  parentId: Types.ObjectId;

  @Prop({
    type: String,
    enum: ['None', 'Like', 'Dislike'],
    default: 'None',
  })
  status: LikeStatus;
}

export type LikeDocument = HydratedDocument<WithTimestamps<Like>>;
export type LikeModel = Model<LikeDocument> & typeof Like;

export const LikeSchema = SchemaFactory.createForClass(Like);
LikeSchema.loadClass(Like);
LikeSchema.index({ userId: 1, parentId: 1 }, { unique: true });
