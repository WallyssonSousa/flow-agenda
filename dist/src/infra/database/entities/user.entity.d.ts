import { Tenant } from './tenant.entity';
import { RefreshToken } from './refresh-token.entity';
export declare enum UserRole {
    OWNER = "OWNER",
    ADMIN = "ADMIN",
    STAFF = "STAFF",
    PROFESSIONAL = "PROFESSIONAL"
}
export declare class User {
    id: string;
    tenantId: string;
    name: string;
    email: string;
    passwordHash: string;
    role: UserRole;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
    tenant: Tenant;
    refreshTokens: RefreshToken[];
}
