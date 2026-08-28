import dotenv from 'dotenv';

dotenv.config();

const DEV_SECRET = 'dev-secret-key';
const DEV_REFRESH_SECRET = 'dev-refresh-secret';
const DEFAULT_PORT = 3000;

const isProduction = process.env.NODE_ENV === 'production';

/**
 * En production, un secret absent ou laissé à sa valeur de développement rend
 * les jetons forgeables par n'importe qui. On refuse de démarrer plutôt que de
 * servir une API authentifiée avec un secret public.
 */
function requireSecret(name: string, value: string | undefined, devFallback: string): string {
  if (!isProduction) {
    return value || devFallback;
  }

  if (!value || value === devFallback) {
    throw new Error(
      `${name} must be set to a strong random value when NODE_ENV=production ` +
        `(missing, or still the development default).`,
    );
  }

  return value;
}

const port = parseInt(process.env.PORT || String(DEFAULT_PORT), 10);
if (Number.isNaN(port)) {
  throw new Error(`PORT must be a number, received "${process.env.PORT}".`);
}

export const config = {
  node_env: process.env.NODE_ENV || 'development',
  port,
  jwt: {
    secret: requireSecret('JWT_SECRET', process.env.JWT_SECRET, DEV_SECRET),
    expire: process.env.JWT_EXPIRE || '1h',
    refreshSecret: requireSecret(
      'JWT_REFRESH_SECRET',
      process.env.JWT_REFRESH_SECRET,
      DEV_REFRESH_SECRET,
    ),
    refreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
  },
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
  isDevelopment: !isProduction,
  isProduction,
};
