import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import * as argon2 from 'argon2';
import { Tenant } from '../../infra/database/entities/tenant.entity';
import { User } from '../../infra/database/entities/user.entity';
import { RefreshToken } from '../../infra/database/entities/refresh-token.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepo: Repository<Tenant>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepo: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  // ─── REGISTER ─────────────────────────────────────────────────────────────
  async register(dto: RegisterDto) {
    const slug = dto.tenantSlug ?? this.generateSlug(dto.tenantName);

    const slugExists = await this.tenantRepo.findOne({ where: { slug } });
    if (slugExists) throw new ConflictException('Slug do tenant já está em uso');

    const passwordHash = await argon2.hash(dto.password);

    // Transação: cria tenant + user atomicamente
    const result = await this.tenantRepo.manager.transaction(async (em) => {
      const tenant = em.create(Tenant, {
        name: dto.tenantName,
        slug,
      });
      await em.save(tenant);

      const user = em.create(User, {
        tenantId:     tenant.id,
        name:         dto.name,
        email:        dto.email,
        passwordHash,
        role:         'OWNER' as any,
      });
      await em.save(user);

      return { tenant, user };
    });

    const tokens = await this.generateTokens(
      result.user.id,
      result.user.email,
      result.tenant.id,
      result.user.role,
    );

    return {
      user:   this.sanitizeUser(result.user),
      tenant: this.sanitizeTenant(result.tenant),
      ...tokens,
    };
  }

  // ─── LOGIN ────────────────────────────────────────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: {
        email:     dto.email,
        active:    true,
        deletedAt: IsNull(),
      },
      relations: ['tenant'],
    });

    if (!user) throw new UnauthorizedException('Credenciais inválidas');

    const passwordValid = await argon2.verify(user.passwordHash, dto.password);
    if (!passwordValid) throw new UnauthorizedException('Credenciais inválidas');

    if (!user.tenant.active) {
      throw new UnauthorizedException('Esta conta está desativada. Entre em contato com o suporte.');
    }

    const tokens = await this.generateTokens(user.id, user.email, user.tenantId, user.role);

    return {
      user:   this.sanitizeUser(user),
      tenant: this.sanitizeTenant(user.tenant),
      ...tokens,
    };
  }

  // ─── REFRESH TOKEN ────────────────────────────────────────────────────────
  async refreshTokens(dto: RefreshTokenDto) {
    const stored = await this.refreshTokenRepo.findOne({
      where:     { token: dto.refreshToken },
      relations: ['user'],
    });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token inválido ou expirado');
    }

    // Rotação: revoga o token atual
    stored.revokedAt = new Date();
    await this.refreshTokenRepo.save(stored);

    const { user } = stored;
    return this.generateTokens(user.id, user.email, user.tenantId, user.role);
  }

  // ─── LOGOUT ───────────────────────────────────────────────────────────────
  async logout(userId: string, refreshToken?: string) {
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
    } else {
      // Revoga todas as sessões do usuário
      await this.refreshTokenRepo
        .createQueryBuilder()
        .update()
        .set({ revokedAt: new Date() })
        .where('user_id = :userId AND revoked_at IS NULL', { userId })
        .execute();
    }

    return { message: 'Logout realizado com sucesso' };
  }

  // ─── ME ───────────────────────────────────────────────────────────────────
  async me(userId: string) {
    const user = await this.userRepo.findOne({
      where:     { id: userId, active: true, deletedAt: IsNull() },
      relations: ['tenant'],
    });

    if (!user) throw new UnauthorizedException('Usuário não encontrado');

    return {
      user:   this.sanitizeUser(user),
      tenant: this.sanitizeTenant(user.tenant),
    };
  }

  // ─── FORGOT PASSWORD ──────────────────────────────────────────────────────
  async forgotPassword(email: string) {
    const user = await this.userRepo.findOne({
      where: { email, active: true, deletedAt: IsNull() },
    });

    if (user) {
      // TODO: gerar token de reset e enviar por email/WhatsApp
      console.log(`[Auth] Forgot password requested for: ${email}`);
    }

    return {
      message: 'Se este email existir, você receberá um link de recuperação em breve.',
    };
  }

  // ─── HELPERS PRIVADOS ─────────────────────────────────────────────────────
  private async generateTokens(
    userId: string,
    email: string,
    tenantId: string,
    role: string,
  ) {
    const payload = { sub: userId, email, tenantId, role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret:     this.config.get('JWT_ACCESS_SECRET'),
        expiresIn:  this.config.get('JWT_ACCESS_EXPIRES_IN', '15m'),
      }),
      this.jwtService.signAsync(payload, {
        secret:     this.config.get('JWT_REFRESH_SECRET'),
        expiresIn:  this.config.get('JWT_REFRESH_EXPIRES_IN', '7d'),
      }),
    ]);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.refreshTokenRepo.save(
      this.refreshTokenRepo.create({ userId, token: refreshToken, expiresAt }),
    );

    return { accessToken, refreshToken };
  }

  private sanitizeUser(user: User) {
    const { passwordHash, ...safe } = user;
    return safe;
  }

  private sanitizeTenant(tenant: Tenant) {
    return {
      id:   tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      plan: tenant.plan,
    };
  }

  private generateSlug(name: string): string {
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }
}
