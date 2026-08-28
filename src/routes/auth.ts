import { Router, Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';
import { ILoginRequest, IRegisterRequest } from '../types';

const router = Router();

router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as IRegisterRequest;
    const result = await AuthService.register(body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body as ILoginRequest;
    const result = await AuthService.login(body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      throw { code: 'INVALID_INPUT', message: 'Refresh token required', statusCode: 400 };
    }

    const payload = AuthService.verifyRefreshToken(refreshToken);
    const tokens = AuthService.generateTokens({
      userId: payload.userId,
      email: payload.email,
    });

    res.status(200).json(tokens);
  } catch (error) {
    next(error);
  }
});

export default router;
