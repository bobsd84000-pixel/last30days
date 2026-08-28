import { AuthService } from '../src/services/AuthService';

describe('AuthService', () => {
  // Le store est un Map au niveau module: sans reset, un beforeEach qui
  // réenregistre le même email lève USER_EXISTS au deuxième cas.
  beforeEach(() => {
    AuthService.reset();
  });

  describe('register', () => {
    it('should register a new user', async () => {
      const result = await AuthService.register({
        email: 'test@example.com',
        password: 'password123',
      });

      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('email', 'test@example.com');
      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should give distinct ids to users registered back to back', async () => {
      const first = await AuthService.register({ email: 'a@example.com', password: 'password123' });
      const second = await AuthService.register({ email: 'b@example.com', password: 'password123' });

      expect(first.id).not.toBe(second.id);
    });

    it('should reject duplicate email', async () => {
      await AuthService.register({ email: 'dup@example.com', password: 'password123' });

      await expect(
        AuthService.register({ email: 'dup@example.com', password: 'password456' }),
      ).rejects.toMatchObject({ code: 'USER_EXISTS', statusCode: 409 });
    });

    it('should reject missing email', async () => {
      await expect(
        AuthService.register({ email: '', password: 'password123' }),
      ).rejects.toMatchObject({ code: 'INVALID_INPUT', statusCode: 400 });
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await AuthService.register({ email: 'user@example.com', password: 'password123' });
    });

    it('should login with correct credentials', async () => {
      const result = await AuthService.login({
        email: 'user@example.com',
        password: 'password123',
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('should reject wrong password', async () => {
      await expect(
        AuthService.login({ email: 'user@example.com', password: 'wrongpassword' }),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', statusCode: 401 });
    });

    it('should reject non-existent user', async () => {
      await expect(
        AuthService.login({ email: 'nonexistent@example.com', password: 'password123' }),
      ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS', statusCode: 401 });
    });

    it('should not let the error reveal whether the account exists', async () => {
      const known = await AuthService.login({
        email: 'user@example.com',
        password: 'wrongpassword',
      }).catch((error) => error);

      const unknown = await AuthService.login({
        email: 'nobody@example.com',
        password: 'wrongpassword',
      }).catch((error) => error);

      expect(known).toEqual(unknown);
    });
  });

  describe('token verification', () => {
    it('should verify valid access token', async () => {
      const { accessToken } = await AuthService.register({
        email: 'verify@example.com',
        password: 'password123',
      });

      const payload = AuthService.verifyAccessToken(accessToken);

      expect(payload).toHaveProperty('userId');
      expect(payload).toHaveProperty('email', 'verify@example.com');
    });

    it('should reject invalid token', () => {
      expect.assertions(2);

      try {
        AuthService.verifyAccessToken('invalid.token.here');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_TOKEN');
        expect(error.statusCode).toBe(401);
      }
    });

    it('should reject an access token presented as a refresh token', async () => {
      expect.assertions(1);
      const { accessToken } = await AuthService.register({
        email: 'mix@example.com',
        password: 'password123',
      });

      try {
        AuthService.verifyRefreshToken(accessToken);
      } catch (error: any) {
        expect(error.code).toBe('INVALID_REFRESH_TOKEN');
      }
    });
  });
});
