import { PostDocument } from '../../../domain/post.model.js';

export class PostViewDTO {
  id: string;
  title: string;
  shortDescription: string;
  content: string;
  blogId: string;
  blogName: string;
  createdAt: string;
  extendedLikesInfo: {
    likesCount: number;
    dislikesCount: number;
    myStatus: 'None' | 'Like' | 'Dislike';
    newestLikes: Array<{ userId: string; login: string; addedAt: string }>;
  };

  static mapToView(
    post: PostDocument,
    myStatus: 'None' | 'Like' | 'Dislike',
  ): PostViewDTO {
    const dto = new PostViewDTO();
    dto.id = post.id;
    dto.title = post.title;
    dto.shortDescription = post.shortDescription;
    dto.content = post.content;
    dto.blogId = post.blogId.toString();
    dto.blogName = post.blogName;
    dto.createdAt = post.createdAt.toISOString();
    dto.extendedLikesInfo = {
      likesCount: post.likesInfo.likesCount,
      dislikesCount: post.likesInfo.dislikesCount,
      myStatus,
      newestLikes: [],
    };
    return dto;
  }
}
