import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import path from 'node:path';

import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { createValidationPipe } from './common/pipes/validation.pipe';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  const configService = app.get(ConfigService);
  const uploadDir = path.resolve(
    configService.get<string>('storage.uploadDir') ?? './uploads'
  );

  app.setGlobalPrefix('api/v1');
  app.useStaticAssets(uploadDir, { prefix: '/uploads/' });
  app.use(cookieParser());
  app.enableCors({
    origin: corsOrigin,
    credentials: true
  });
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  const port = Number(process.env.APP_PORT ?? 3000);

  await app.listen(port);
}

void bootstrap();
