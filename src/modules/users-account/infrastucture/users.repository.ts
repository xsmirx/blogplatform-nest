import { InjectModel } from '@nestjs/mongoose';
import { Injectable } from '@nestjs/common';
import { User, UserDocument, type UserModel } from '../domain/user.entity.js';
import { isValidObjectId } from 'mongoose';

@Injectable()
export class UsersRepository {
  constructor(@InjectModel(User.name) private UserModel: UserModel) {}

  async findById(id: string): Promise<UserDocument | null> {
    if (!isValidObjectId(id)) return null;
    return this.UserModel.findOne({ _id: id, deleted: false });
  }

  async findByLogin(login: string): Promise<UserDocument | null> {
    return this.UserModel.findOne({ login, deleted: false });
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.UserModel.findOne({ email, deleted: false });
  }

  async findByLoginOrEmail(loginOrEmail: string) {
    return this.UserModel.findOne({
      $or: [{ login: loginOrEmail }, { email: loginOrEmail }],
      deleted: false,
    });
  }

  async findByConfirmationCode(code: string): Promise<UserDocument | null> {
    return this.UserModel.findOne({
      'emailConfirmation.confirmationCode': code,
      deleted: false,
    });
  }

  async delete(id: string) {
    if (!isValidObjectId(id)) return false;
    const result = await this.UserModel.findByIdAndDelete(id);
    return result !== null;
  }

  async save(user: UserDocument) {
    await user.save();
  }
}
