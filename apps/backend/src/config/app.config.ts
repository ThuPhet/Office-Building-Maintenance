import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  port: Number(process.env.APP_PORT ?? 3000),
  baseUrl: process.env.APP_BASE_URL ?? 'http://localhost:3000',
  nodeEnv: process.env.NODE_ENV ?? 'development',
  version: process.env.APP_VERSION ?? '0.1.0'
}));
