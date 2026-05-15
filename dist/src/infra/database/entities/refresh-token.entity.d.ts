import { User } from './user.entity';
export declare class RefreshToken {
    id: string;
    userId: string;
    token: string;
    expiresAt: Date;
    createdAt: Date;
    revokedAt: Date | null;
    user: User;
}
