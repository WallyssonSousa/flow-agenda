/**
 * DataSource para uso exclusivo da CLI do TypeORM:
 *   npx typeorm migration:generate
 *   npx typeorm migration:run
 *   npx typeorm migration:revert
 *
 * Carrega as variáveis do .env automaticamente.
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { Tenant } from './entities/tenant.entity';
import { User } from './entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: [Tenant, User, RefreshToken],
  migrations: ['src/infra/database/migrations/*.ts'],
  migrationsTableName: 'typeorm_migrations',
  synchronize: false,
  logging: true,
});
