"use client";

import { useState } from "react";
import { createRequest, getRequests, updateRequestStatus } from "@/actions/request-actions";
import { Button } from "@/components/ui/button";
import { EarlyAccessRequest } from "@/types";

export default function TestDBPage() {
    const [logs, setLogs] = useState<string[]>([]);
    const [requests, setRequests] = useState<EarlyAccessRequest[]>([]);

    const addLog = (msg: string) => setLogs((prev) => [...prev, `${new Date().toISOString()}: ${msg}`]);

    const handleCreate = async () => {
        addLog("Creating request...");
        const dummyData = {
            email: `test-${Date.now()}@example.com`,
            description: "individual",
            frustration: "mixed_money",
            trackingMethod: "spreadsheet",
            feedback: "Testing integration",
        } as any;

        const res = await createRequest(dummyData);
        if (res.success) {
            addLog(`Created: ${res.data._id}`);
            handleFetch();
        } else {
            addLog(`Error creating: ${res.error}`);
        }
    };

    const handleFetch = async () => {
        addLog("Fetching requests...");
        const res = await getRequests();
        if (res.success) {
            setRequests(res.data);
            addLog(`Fetched ${res.data.length} requests`);
        } else {
            addLog(`Error fetching: ${res.error}`);
        }
    };

    const handleUpdate = async (id: string, status: 'granted' | 'rejected') => {
        addLog(`Updating request ${id} to ${status}...`);
        const res = await updateRequestStatus(id, status);
        if (res.success) {
            addLog(`Updated: ${res.data._id} to ${res.data.status}`);
            handleFetch();
        } else {
            addLog(`Error updating: ${res.error}`);
        }
    };

    return (
        <div className="p-8 space-y-4">
            <h1 className="text-2xl font-bold">MongoDB Integration Test</h1>

            <div className="flex gap-4">
                <Button onClick={handleCreate}>Create Test Request</Button>
                <Button onClick={handleFetch} variant="secondary">Fetch Requests</Button>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="border p-4 rounded overflow-auto h-96">
                    <h2 className="font-semibold mb-2">Requests ({requests.length})</h2>
                    {requests.map((r) => (
                        <div key={r._id} className="mb-4 p-2 border rounded text-sm">
                            <p>ID: {r._id}</p>
                            <p>Email: {r.email}</p>
                            <p>Status: {r.status}</p>
                            <div className="flex gap-2 mt-2">
                                <Button size="sm" onClick={() => handleUpdate(r._id, 'granted')}>Grant</Button>
                                <Button size="sm" variant="destructive" onClick={() => handleUpdate(r._id, 'rejected')}>Reject</Button>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="border p-4 rounded overflow-auto h-96 bg-slate-900 text-green-400 font-mono text-xs">
                    <h2 className="font-semibold mb-2 text-white">Logs</h2>
                    {logs.map((log, i) => (
                        <div key={i}>{log}</div>
                    ))}
                </div>
            </div>
        </div>
    );
}
