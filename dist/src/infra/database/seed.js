"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
require("reflect-metadata");
const data_source_1 = require("./data-source");
const tenant_entity_1 = require("./entities/tenant.entity");
const user_entity_1 = require("./entities/user.entity");
const argon2 = __importStar(require("argon2"));
async function seed() {
    await data_source_1.AppDataSource.initialize();
    console.log('🌱 Conectado ao banco — iniciando seed...');
    const tenantRepo = data_source_1.AppDataSource.getRepository(tenant_entity_1.Tenant);
    const userRepo = data_source_1.AppDataSource.getRepository(user_entity_1.User);
    const exists = await tenantRepo.findOne({ where: { slug: 'demo-barbearia' } });
    if (exists) {
        console.log('⚠️  Seed já executado. Pulando.');
        await data_source_1.AppDataSource.destroy();
        return;
    }
    const tenant = tenantRepo.create({
        name: 'Barbearia Demo',
        slug: 'demo-barbearia',
        plan: 'pro',
        active: true,
    });
    await tenantRepo.save(tenant);
    const user = userRepo.create({
        tenantId: tenant.id,
        name: 'Admin Demo',
        email: 'admin@demo.com',
        passwordHash: await argon2.hash('Demo@123'),
        role: user_entity_1.UserRole.OWNER,
        active: true,
    });
    await userRepo.save(user);
    console.log('✅ Seed concluído!');
    console.log('   📧 Email: admin@demo.com');
    console.log('   🔑 Senha: Demo@123');
    await data_source_1.AppDataSource.destroy();
}
seed().catch((err) => {
    console.error('❌ Erro no seed:', err);
    process.exit(1);
});
//# sourceMappingURL=seed.js.map