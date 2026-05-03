import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api', { exclude: ['/admin', '/admin/*path'] });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`LegalConnect API running on http://localhost:${port}`);
  console.log(`Admin panel: http://localhost:${port}/admin`);
}
bootstrap();
