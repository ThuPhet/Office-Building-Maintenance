import { registerAs } from '@nestjs/config';

export const databaseConfig = registerAs('database', () => ({
  url:
    process.env.DATABASE_URL ??
    'mysql://root:root@localhost:3306/office_building_maintenance'
}));
