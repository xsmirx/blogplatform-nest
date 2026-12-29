import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Like, type LikeModel } from '../domain/like.model.js';

@Injectable()
export class LikesRepository {
  constructor(
    @InjectModel(Like.name) protected readonly likeModel: LikeModel,
  ) {}

  public async findById(id: string) {
    return await this.likeModel.findById(id);
  }

  public async countByParent(parentId: string) {
    const likes = this.likeModel.countDocuments({
      parentId: parentId,
      status: 'Like',
    });
    const dislikes = this.likeModel.countDocuments({
      parentId: parentId,
      status: 'Dislike',
    });

    const [likesCount, dislikesCount] = await Promise.all([likes, dislikes]);

    return { likesCount, dislikesCount };
  }

  public async setStatus({
    userId,
    parentId,
    status,
  }: {
    userId: string;
    parentId: string;
    status: 'None' | 'Like' | 'Dislike';
  }) {
    await this.likeModel.updateOne(
      { userId, parentId },
      { $set: { status } },
      { upsert: true, runValidators: true },
    );
  }

  public async delete(id: string) {
    return await this.likeModel.findByIdAndDelete(id);
  }

  public async save(like: any) {
    await like.save();
  }
}
