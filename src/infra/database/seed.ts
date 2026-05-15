/**
 * Seed de desenvolvimento — popula o banco com dados demo.
 * Rodar: npm run db:seed
 */
import 'reflect-metadata';
import { AppDataSource } from './data-source';
import { Tenant } from './entities/tenant.entity';
import { User, UserRole } from './entities/user.entity';
import * as argon2 from 'argon2';

async function seed() {
  await AppDataSource.initialize();
  console.log('🌱 Conectado ao banco — iniciando seed...');

  const tenantRepo = AppDataSource.getRepository(Tenant);
  const userRepo   = AppDataSource.getRepository(User);

  // Verifica se já existe
  const exists = await tenantRepo.findOne({ where: { slug: 'demo-barbearia' } });
  if (exists) {
    console.log('⚠️  Seed já executado. Pulando.');
    await AppDataSource.destroy();
    return;
  }

  // Cria tenant
  const tenant = tenantRepo.create({
    name:   'Barbearia Demo',
    slug:   'demo-barbearia',
    plan:   'pro',
    active: true,
  });
  await tenantRepo.save(tenant);

  // Cria usuário owner
  const user = userRepo.create({
    tenantId:     tenant.id,
    name:         'Admin Demo',
    email:        'admin@demo.com',
    passwordHash: await argon2.hash('Demo@123'),
    role:         UserRole.OWNER,
    active:       true,
  });
  await userRepo.save(user);

  console.log('✅ Seed concluído!');
  console.log('   📧 Email: admin@demo.com');
  console.log('   🔑 Senha: Demo@123');

  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Erro no seed:', err);
  process.exit(1);
});
