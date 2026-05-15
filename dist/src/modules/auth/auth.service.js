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
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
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
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const argon2 = __importStar(require("argon2"));
const tenant_entity_1 = require("../../infra/database/entities/tenant.entity");
const user_entity_1 = require("../../infra/database/entities/user.entity");
const refresh_token_entity_1 = require("../../infra/database/entities/refresh-token.entity");
let AuthService = class AuthService {
    tenantRepo;
    userRepo;
    refreshTokenRepo;
    jwtService;
    config;
    constructor(tenantRepo, userRepo, refreshTokenRepo, jwtService, config) {
        this.tenantRepo = tenantRepo;
        this.userRepo = userRepo;
        this.refreshTokenRepo = refreshTokenRepo;
        this.jwtService = jwtService;
        this.config = config;
    }
    async register(dto) {
        const slug = dto.tenantSlug ?? this.generateSlug(dto.tenantName);
        const slugExists = await this.tenantRepo.findOne({ where: { slug } });
        if (slugExists)
            throw new common_1.ConflictException('Slug do tenant já está em uso');
        const passwordHash = await argon2.hash(dto.password);
        const result = await this.tenantRepo.manager.transaction(async (em) => {
            const tenant = em.create(tenant_entity_1.Tenant, {
                name: dto.tenantName,
                slug,
            });
            await em.save(tenant);
            const user = em.create(user_entity_1.User, {
                tenantId: tenant.id,
                name: dto.name,
                email: dto.email,
                passwordHash,
                role: 'OWNER',
            });
            await em.save(user);
            return { tenant, user };
        });
        const tokens = await this.generateTokens(result.user.id, result.user.email, result.tenant.id, result.user.role);
        return {
            user: this.sanitizeUser(result.user),
            tenant: this.sanitizeTenant(result.tenant),
            ...tokens,
        };
    }
    async login(dto) {
        const user = await this.userRepo.findOne({
            where: {
                email: dto.email,
                active: true,
                deletedAt: (0, typeorm_2.IsNull)(),
            },
            relations: ['tenant'],
        });
        if (!user)
            throw new common_1.UnauthorizedException('Credenciais inválidas');
        const passwordValid = await argon2.verify(user.passwordHash, dto.password);
        if (!passwordValid)
            throw new common_1.UnauthorizedException('Credenciais inválidas');
        if (!user.tenant.active) {
            throw new common_1.UnauthorizedException('Esta conta está desativada. Entre em contato com o suporte.');
        }
        const tokens = await this.generateTokens(user.id, user.email, user.tenantId, user.role);
        return {
            user: this.sanitizeUser(user),
            tenant: this.sanitizeTenant(user.tenant),
            ...tokens,
        };
    }
    async refreshTokens(dto) {
        const stored = await this.refreshTokenRepo.findOne({
            where: { token: dto.refreshToken },
            relations: ['user'],
        });
        if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
            throw new common_1.UnauthorizedException('Refresh token inválido ou expirado');
        }
        stored.revokedAt = new Date();
        await this.refreshTokenRepo.save(stored);
        const { user } = stored;
        return this.generateTokens(user.id, user.email, user.tenantId, user.role);
    }
    async logout(userId, refreshToken) {
        if (refreshToken) {
            await this.refreshTokenRepo
                .createQueryBuilder()
                .update()
                .set({ revokedAt: new Date() })
                .where('user_id = :userId AND token = :token AND revoked_at IS NULL', {
                userId,
                token: refreshToken,
            })
                .execute();
        }
        else {
            await this.refreshTokenRepo
                .createQueryBuilder()
                .update()
                .set({ revokedAt: new Date() })
                .where('user_id = :userId AND revoked_at IS NULL', { userId })
                .execute();
        }
        return { message: 'Logout realizado com sucesso' };
    }
    async me(userId) {
        const user = await this.userRepo.findOne({
            where: { id: userId, active: true, deletedAt: (0, typeorm_2.IsNull)() },
            relations: ['tenant'],
        });
        if (!user)
            throw new common_1.UnauthorizedException('Usuário não encontrado');
        return {
            user: this.sanitizeUser(user),
            tenant: this.sanitizeTenant(user.tenant),
        };
    }
    async forgotPassword(email) {
        const user = await this.userRepo.findOne({
            where: { email, active: true, deletedAt: (0, typeorm_2.IsNull)() },
        });
        if (user) {
            console.log(`[Auth] Forgot password requested for: ${email}`);
        }
        return {
            message: 'Se este email existir, você receberá um link de recuperação em breve.',
        };
    }
    async generateTokens(userId, email, tenantId, role) {
        const payload = { sub: userId, email, tenantId, role };
        const [accessToken, refreshToken] = await Promise.all([
            this.jwtService.signAsync(payload, {
                secret: this.config.get('JWT_ACCESS_SECRET'),
                expiresIn: this.config.get('JWT_ACCESS_EXPIRES_IN', '15m'),
            }),
            this.jwtService.signAsync(payload, {
                secret: this.config.get('JWT_REFRESH_SECRET'),
                expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
            }),
        ]);
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        await this.refreshTokenRepo.save(this.refreshTokenRepo.create({ userId, token: refreshToken, expiresAt }));
        return { accessToken, refreshToken };
    }
    sanitizeUser(user) {
        const { passwordHash, ...safe } = user;
        return safe;
    }
    sanitizeTenant(tenant) {
        return {
            id: tenant.id,
            name: tenant.name,
            slug: tenant.slug,
            plan: tenant.plan,
        };
    }
    generateSlug(name) {
        return name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim();
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(1, (0, typeorm_1.InjectRepository)(user_entity_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(refresh_token_entity_1.RefreshToken)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        jwt_1.JwtService,
        config_1.ConfigService])
], AuthService);
//# sourceMappingURL=auth.service.js.map