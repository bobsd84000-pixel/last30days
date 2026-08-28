import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/AuthService';
import { IJWTPayload } from '../types';

declare global {
  namespace Express {
    interface Request {
      user?: IJWTPayload;
    }
  }
}

export const authenticateJWT = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: {
        code: 'NO_TOKEN',
        message: 'Missing authorization token',
        statusCode: 401,
      },
    });
  }

  const token = authHeader.slice(7);

  try {
    const payload = AuthService.verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error: any) {
    return res.status(401).json({
      error: {
        code: error.code || 'INVALID_TOKEN',
        message: error.message || 'Invalid token',
        statusCode: 401,
      },
    });
  }
};

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message = err.message || 'Internal server error';

  res.status(statusCode).json({
    error: {
      code,
      message,
      statusCode,
    },
  });
};
