import { Injectable } from '@nestjs/common';
import { UsersRepository } from '../infrastucture/users.repository.js';
import { BcryptAdapter } from '../infrastucture/bcrypt.adapter.js';
import { UserContextDto } from '../guargs/dto/user-context.dto.js';

@Injectable()
export class AuthService {
  constructor(
    protected readonly usersRepository: UsersRepository,
    protected readonly bcryptAdapter: BcryptAdapter,
  ) {}

  async validateUser(
    loginOrEmail: string,
    password: string,
  ): Promise<UserContextDto | null> {
    const user = await this.usersRepository.findByLoginOrEmail(loginOrEmail);
    if (!user) {
      return null;
    }
    const isPasswordValid = await this.bcryptAdapter.checkPassword(
      password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      return null;
    }
    return { id: user.id, login: user.login };
  }
}
