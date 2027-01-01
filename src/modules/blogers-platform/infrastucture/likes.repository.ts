import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Like, type LikeModel } from '../domain/like.model.js';

@Injectable()
export class LikesRepository {
  constructor(
    @InjectModel(Like.name) protected readonly likeModel: LikeModel,
  ) {}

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

  public async getNewestLikes(parentId: string) {
    const lastLikes = await this.likeModel
      .find({
        parentId: parentId,
        status: 'Like',
      })
      .sort({ createdAt: -1 })
      .limit(3);

    return lastLikes.map((like) => ({
      userId: like.userId,
      login: like.userLogin,
      addedAt: like.createdAt,
    }));
  }

  public async setStatus({
    userId,
    userLogin,
    parentId,
    status,
  }: {
    userId: string;
    userLogin: string;
    parentId: string;
    status: 'None' | 'Like' | 'Dislike';
  }) {
    await this.likeModel.updateOne(
      { userId, parentId },
      { $set: { status, userLogin } },
      { upsert: true, runValidators: true },
    );
  }
}
