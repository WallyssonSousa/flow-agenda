import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { Tenant } from '../../infra/database/entities/tenant.entity';
import { User } from '../../infra/database/entities/user.entity';
import { RefreshToken } from '../../infra/database/entities/refresh-token.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
export declare class AuthService {
    private readonly tenantRepo;
    private readonly userRepo;
    private readonly refreshTokenRepo;
    private readonly jwtService;
    private readonly config;
    constructor(tenantRepo: Repository<Tenant>, userRepo: Repository<User>, refreshTokenRepo: Repository<RefreshToken>, jwtService: JwtService, config: ConfigService);
    register(dto: RegisterDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            tenantId: string;
            name: string;
            email: string;
            role: import("../../infra/database/entities/user.entity").UserRole;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            tenant: Tenant;
            refreshTokens: RefreshToken[];
        };
        tenant: {
            id: string;
            name: string;
            slug: string;
            plan: string;
        };
    }>;
    login(dto: LoginDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            tenantId: string;
            name: string;
            email: string;
            role: import("../../infra/database/entities/user.entity").UserRole;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            tenant: Tenant;
            refreshTokens: RefreshToken[];
        };
        tenant: {
            id: string;
            name: string;
            slug: string;
            plan: string;
        };
    }>;
    refreshTokens(dto: RefreshTokenDto): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    logout(userId: string, refreshToken?: string): Promise<{
        message: string;
    }>;
    me(userId: string): Promise<{
        user: {
            id: string;
            tenantId: string;
            name: string;
            email: string;
            role: import("../../infra/database/entities/user.entity").UserRole;
            active: boolean;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            tenant: Tenant;
            refreshTokens: RefreshToken[];
        };
        tenant: {
            id: string;
            name: string;
            slug: string;
            plan: string;
        };
    }>;
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    private generateTokens;
    private sanitizeUser;
    private sanitizeTenant;
    private generateSlug;
}
