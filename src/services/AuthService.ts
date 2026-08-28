import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { config } from '../config/env';
import { IUser, IJWTPayload, ILoginRequest, IRegisterRequest, IAuthResponse } from '../types';

const BCRYPT_ROUNDS = 10;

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

    const hashedPassword = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const userId = randomUUID();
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

    // Même code et même message dans les deux cas: un code distinct par cas
    // permettrait d'énumérer les comptes existants depuis l'extérieur.
    const invalidCredentials = {
      code: 'INVALID_CREDENTIALS',
      message: 'Invalid credentials',
      statusCode: 401,
    };

    const user = users.get(email);
    if (!user) {
      throw invalidCredentials;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw invalidCredentials;
    }

    const tokens = this.generateTokens({ userId: user.id, email: user.email });
    return {
      id: user.id,
      email: user.email,
      ...tokens,
    };
  }

  static generateTokens(payload: { userId: string; email: string }) {
    // expiresIn est typé `number | StringValue` par @types/jsonwebtoken;
    // la valeur vient de l'environnement et n'est qu'une `string`.
    const accessExpire = config.jwt.expire as jwt.SignOptions['expiresIn'];
    const refreshExpire = config.jwt.refreshExpire as jwt.SignOptions['expiresIn'];

    const accessToken = jwt.sign(payload, config.jwt.secret, {
      expiresIn: accessExpire,
    });

    const refreshToken = jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: refreshExpire,
    });

    return { accessToken, refreshToken };
  }

  /** Vide le store. Réservé aux tests — l'état module est partagé entre les cas. */
  static reset(): void {
    users.clear();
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
