import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { IUser, IJWTPayload, ILoginRequest, IRegisterRequest, IAuthResponse } from '../types';

// In-memory storage (replace with DB in production)
const users: Map<string, IUser> = new Map();

export class AuthService {
  static async register(req: IRegisterRequest): Promise<IAuthResponse> {
    const { email, password } = req;

    if (!email || !password) {
      throw { code: 'INVALID_INPUT', message: 'Email and password required', statusCode: 400 };
    }

    if (users.has(email)) {
      throw { code: 'USER_EXISTS', message: 'User already exists', statusCode: 409 };
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = `user_${Date.now()}`;
    const user: IUser = {
      id: userId,
      email,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    users.set(email, user);

    const tokens = this.generateTokens({ userId, email });
    return {
      id: user.id,
      email: user.email,
      ...tokens,
    };
  }

  static async login(req: ILoginRequest): Promise<IAuthResponse> {
    const { email, password } = req;

    if (!email || !password) {
      throw { code: 'INVALID_INPUT', message: 'Email and password required', statusCode: 400 };
    }

    const user = users.get(email);
    if (!user) {
      throw { code: 'USER_NOT_FOUND', message: 'Invalid credentials', statusCode: 401 };
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw { code: 'INVALID_PASSWORD', message: 'Invalid credentials', statusCode: 401 };
    }

    const tokens = this.generateTokens({ userId: user.id, email: user.email });
    return {
      id: user.id,
      email: user.email,
      ...tokens,
    };
  }

  static generateTokens(payload: { userId: string; email: string }) {
    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: config.jwt.expire,
    });

    const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpire,
    });

    return { accessToken, refreshToken };
  }

  static verifyAccessToken(token: string): IJWTPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as IJWTPayload;
    } catch {
      throw { code: 'INVALID_TOKEN', message: 'Invalid or expired token', statusCode: 401 };
    }
  }

  static verifyRefreshToken(token: string): IJWTPayload {
    try {
      return jwt.verify(token, config.jwt.refreshSecret) as IJWTPayload;
    } catch {
      throw { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token', statusCode: 401 };
    }
  }
}
