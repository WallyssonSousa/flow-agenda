import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed...');

  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-barbearia' },
    update: {},
    create: {
      name: 'Barbearia Demo',
      slug: 'demo-barbearia',
      plan: 'pro',
      users: {
        create: {
          name: 'Admin Demo',
          email: 'admin@demo.com',
          passwordHash: await argon2.hash('Demo@123'),
          role: 'OWNER',
        },
      },
    },
  });

  console.log(`✅ Tenant criado: ${tenant.name}`);
  console.log('📧 Login: admin@demo.com');
  console.log('🔑 Senha: Demo@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
