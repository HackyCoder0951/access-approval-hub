export type EarlyAccessStatus = 'pending' | 'granted' | 'rejected';

export interface EarlyAccessRequest {
    _id: string;
    email: string;
    description: 'individual' | 'freelancer' | 'business' | 'exploring';
    frustration: 'unknown_spending' | 'hard_to_track' | 'mixed_money' | 'clarity_needed';
    trackingMethod: 'no_track' | 'notes' | 'spreadsheet' | 'software' | 'multiple_apps';
    feedback?: string;
    status: EarlyAccessStatus;
    ip?: string;
    userAgent?: string;
    meta?: Record<string, any>;
    createdAt: string;
    updatedAt: string;
}
