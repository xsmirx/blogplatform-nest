import type { HttpRequest, TestAppContext } from '../setup/init-app.js';
import { PATHS } from '../setup/constants.js';
import type {
  CommentInputModel,
  CommentViewModel,
  LikeStatus,
} from './data.js';

function withBearer(req: HttpRequest, token?: string | null): HttpRequest {
  return token ? req.set('Authorization', `Bearer ${token}`) : req;
}

/**
 * Обёртка над HTTP-вызовами модуля Comments.
 * Создание и список комментариев живут в PostsTestManager
 * (/posts/{postId}/comments).
 */
export class CommentsTestManager {
  constructor(private readonly ctx: TestAppContext) {}

  getById(id: string, token?: string | null): HttpRequest {
    return withBearer(this.ctx.http().get(`${PATHS.comments}/${id}`), token);
  }

  update(
    id: string,
    body: Partial<CommentInputModel> | Record<string, unknown>,
    token?: string | null,
  ): HttpRequest {
    return withBearer(
      this.ctx.http().put(`${PATHS.comments}/${id}`).send(body),
      token,
    );
  }

  delete(id: string, token?: string | null): HttpRequest {
    return withBearer(this.ctx.http().delete(`${PATHS.comments}/${id}`), token);
  }

  likeStatus(
    id: string,
    body: { likeStatus?: unknown } | Record<string, unknown>,
    token?: string | null,
  ): HttpRequest {
    return withBearer(
      this.ctx.http().put(`${PATHS.comments}/${id}/like-status`).send(body),
      token,
    );
  }

  // ---------- составные сценарии ----------

  async like(id: string, likeStatus: LikeStatus, token: string): Promise<void> {
    await this.likeStatus(id, { likeStatus }, token).expect(204);
  }

  async getByIdAndGet(id: string, token?: string): Promise<CommentViewModel> {
    const response = await this.getById(id, token).expect(200);
    return response.body as CommentViewModel;
  }
}
