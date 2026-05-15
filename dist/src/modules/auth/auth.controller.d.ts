import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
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
            tenant: import("../../infra/database/entities/tenant.entity").Tenant;
            refreshTokens: import("../../infra/database/entities/refresh-token.entity").RefreshToken[];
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
            tenant: import("../../infra/database/entities/tenant.entity").Tenant;
            refreshTokens: import("../../infra/database/entities/refresh-token.entity").RefreshToken[];
        };
        tenant: {
            id: string;
            name: string;
            slug: string;
            plan: string;
        };
    }>;
    refresh(dto: RefreshTokenDto): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    logout(userId: string, body: {
        refreshToken?: string;
    }): Promise<{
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
            tenant: import("../../infra/database/entities/tenant.entity").Tenant;
            refreshTokens: import("../../infra/database/entities/refresh-token.entity").RefreshToken[];
        };
        tenant: {
            id: string;
            name: string;
            slug: string;
            plan: string;
        };
    }>;
    forgotPassword(dto: ForgotPasswordDto): Promise<{
        message: string;
    }>;
}
