'use server';

import dbConnect from '@/lib/db';
import EarlyAccess, { IEarlyAccess } from '@/models/EarlyAccess';

export async function createRequest(data: Partial<IEarlyAccess>) {
    await dbConnect();

    try {
        const request = await EarlyAccess.create(data);
        return { success: true, data: JSON.parse(JSON.stringify(request)) };
    } catch (error: any) {
        if (error.code === 11000) {
            return { success: false, error: 'Email already exists' };
        }
        return { success: false, error: error.message };
    }
}

export async function getRequests() {
    await dbConnect();

    try {
        const requests = await EarlyAccess.find({}).sort({ createdAt: -1 });
        return { success: true, data: JSON.parse(JSON.stringify(requests)) };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateRequestStatus(id: string, status: 'pending' | 'granted' | 'rejected') {
    await dbConnect();

    try {
        const request = await EarlyAccess.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );
        if (!request) {
            return { success: false, error: "Request not found" };
        }
        return { success: true, data: JSON.parse(JSON.stringify(request)) };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function getRequestByEmail(email: string) {
    await dbConnect();
    try {
        const request = await EarlyAccess.findOne({ email });
        return { success: true, data: request ? JSON.parse(JSON.stringify(request)) : null };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
