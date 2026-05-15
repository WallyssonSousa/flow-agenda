export declare class Tenant {
    id: string;
    name: string;
    slug: string;
    plan: string;
    active: boolean;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
    users: any[];
}
