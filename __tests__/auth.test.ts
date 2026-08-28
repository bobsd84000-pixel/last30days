import { AuthService } from '../src/services/AuthService';

describe('AuthService', () => {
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

    it('should reject duplicate email', async () => {
      await AuthService.register({
        email: 'dup@example.com',
        password: 'password123',
      });

      try {
        await AuthService.register({
          email: 'dup@example.com',
          password: 'password456',
        });
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('USER_EXISTS');
        expect(error.statusCode).toBe(409);
      }
    });

    it('should reject missing email', async () => {
      try {
        await AuthService.register({
          email: '',
          password: 'password123',
        });
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_INPUT');
        expect(error.statusCode).toBe(400);
      }
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await AuthService.register({
        email: 'user@example.com',
        password: 'password123',
      });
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
      try {
        await AuthService.login({
          email: 'user@example.com',
          password: 'wrongpassword',
        });
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_PASSWORD');
        expect(error.statusCode).toBe(401);
      }
    });

    it('should reject non-existent user', async () => {
      try {
        await AuthService.login({
          email: 'nonexistent@example.com',
          password: 'password123',
        });
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('USER_NOT_FOUND');
        expect(error.statusCode).toBe(401);
      }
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
      try {
        AuthService.verifyAccessToken('invalid.token.here');
        fail('Should have thrown');
      } catch (error: any) {
        expect(error.code).toBe('INVALID_TOKEN');
        expect(error.statusCode).toBe(401);
      }
    });
  });
});
