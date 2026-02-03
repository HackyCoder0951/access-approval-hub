import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IEarlyAccess extends Document {
    email: string;
    description: 'individual' | 'freelancer' | 'business' | 'exploring';
    frustration: 'unknown_spending' | 'hard_to_track' | 'mixed_money' | 'clarity_needed';
    trackingMethod: 'no_track' | 'notes' | 'spreadsheet' | 'software' | 'multiple_apps';
    feedback?: string;
    status: 'pending' | 'granted' | 'rejected';
    ip?: string;
    userAgent?: string;
    meta?: any;
    createdAt: Date;
    updatedAt: Date;
}

const EarlyAccessSchema = new Schema<IEarlyAccess>(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, 'Please use a valid email address.'],
        },
        description: {
            type: String,
            required: true,
            enum: ['individual', 'freelancer', 'business', 'exploring'],
        },
        frustration: {
            type: String,
            required: true,
            enum: ['unknown_spending', 'hard_to_track', 'mixed_money', 'clarity_needed'],
        },
        trackingMethod: {
            type: String,
            required: true,
            enum: ['no_track', 'notes', 'spreadsheet', 'software', 'multiple_apps'],
        },
        feedback: { type: String },
        status: {
            type: String,
            enum: ['pending', 'granted', 'rejected'],
            default: 'pending',
        },
        ip: { type: String },
        userAgent: { type: String },
        meta: { type: Schema.Types.Mixed },
    },
    { timestamps: true }
);

// Prevent overwrite of the model if it already exists (Next.js hot reloading)
const EarlyAccess: Model<IEarlyAccess> =
    mongoose.models.EarlyAccess || mongoose.model<IEarlyAccess>('EarlyAccess', EarlyAccessSchema);

export default EarlyAccess;
