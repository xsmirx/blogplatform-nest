import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';
import { HydratedDocument, Model, Types, WithTimestamps } from 'mongoose';

@Schema({ _id: false })
export class LikesInfo {
  @Prop({ type: Number, default: 0 })
  likesCount: number;

  @Prop({ type: Number, default: 0 })
  dislikesCount: number;
}

@Schema({ _id: false })
export class NewestLike {
  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  userId: Types.ObjectId;

  @Prop({ type: String, required: true })
  login: string;

  @Prop({ type: Date, required: true })
  addedAt: Date;
}

export const NewestLikeSchema = SchemaFactory.createForClass(NewestLike);

@Schema({ timestamps: true })
export class Post {
  @Prop({ type: String, minLength: 1, maxLength: 256, required: true })
  title: string;

  @Prop({ type: String, minLength: 1, maxLength: 512, required: true })
  shortDescription: string;

  @Prop({ type: String, minLength: 1, maxLength: 1024, required: true })
  content: string;

  @Prop({ type: mongoose.Schema.Types.ObjectId, required: true })
  blogId: Types.ObjectId;

  @Prop({ type: String, minLength: 1, maxLength: 256, required: true })
  blogName: string;

  @Prop({
    type: LikesInfo,
    required: true,
    default: () => ({ likesCount: 0, dislikesCount: 0 }),
  })
  likesInfo: LikesInfo;

  @Prop({ type: [NewestLikeSchema], default: [] })
  newestLikes: NewestLike[];

  static creeateInstance({
    title,
    shortDescription,
    content,
    blogId,
    blogName,
  }: {
    title: string;
    shortDescription: string;
    content: string;
    blogId: string;
    blogName: string;
  }) {
    const post = new this();
    post.title = title;
    post.shortDescription = shortDescription;
    post.content = content;
    post.blogId = new Types.ObjectId(blogId);
    post.blogName = blogName;
    post.likesInfo = { likesCount: 0, dislikesCount: 0 };
    return post as PostDocument;
  }

  public update(blog: Omit<Partial<Post>, 'blogId'> & { blogId: string }) {
    this.title = blog.title || this.title;
    this.shortDescription = blog.shortDescription || this.shortDescription;
    this.content = blog.content || this.content;
    this.blogId = blog.blogId ? new Types.ObjectId(blog.blogId) : this.blogId;
    this.blogName = blog.blogName || this.blogName;
  }

  public updateLikesInfo(likesCount: number, dislikesCount: number) {
    this.likesInfo.likesCount = likesCount;
    this.likesInfo.dislikesCount = dislikesCount;
  }

  public updateNewestLikes(newestLikes: NewestLike[]) {
    this.newestLikes = newestLikes;
  }
}

export type PostDocument = HydratedDocument<WithTimestamps<Post>>;
export type PostModel = Model<PostDocument> & typeof Post;

export const PostSchema = SchemaFactory.createForClass(Post);
PostSchema.loadClass(Post);
