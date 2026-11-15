import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from '../infrastucture/users.repository.js';

@Injectable()
export class UserService {
  constructor(protected readonly usersRepository: UsersRepository) {}

  async delete(id: string) {
    const result = await this.usersRepository.delete(id);
    if (!result) throw new NotFoundException();
  }
}
