"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
    Shield,
    LogOut,
    FileText,
    Settings,
    Clock,
    CheckCircle,
    XCircle,
    RefreshCw,
    Eye,
} from "lucide-react";
import RequestModal from "@/components/RequestModal";
import ApiConfigPanel from "@/components/ApiConfigPanel";

type RequestStatus = "Pending" | "Approved" | "Rejected";

interface ApiRequest {
    id: string;
    email: string;
    reason: string | null;
    metadata: Record<string, unknown>;
    status: RequestStatus;
    created_at: string;
    updated_at: string;
    reviewed_by: string | null;
    reviewed_at: string | null;
}

export default function Dashboard() {
    const { user, isLoading: authLoading, isAdmin, signOut } = useAuth();
    const router = useRouter();
    const [requests, setRequests] = useState<ApiRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState<ApiRequest | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/auth");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (user && isAdmin) {
            fetchRequests();
        } else if (user && !isAdmin && !authLoading) {
            setIsLoading(false);
        }
    }, [user, isAdmin, authLoading]);

    const fetchRequests = async () => {
        setIsLoading(true);
        const { data, error } = await supabase
            .from("api_requests")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            toast.error("Failed to fetch requests");
            console.error(error);
        } else {
            setRequests(data as ApiRequest[]);
        }
        setIsLoading(false);
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await fetchRequests();
        setIsRefreshing(false);
        toast.success("Requests refreshed");
    };

    const handleStatusUpdate = async (id: string, status: RequestStatus) => {
        const { error } = await supabase
            .from("api_requests")
            .update({
                status,
                reviewed_by: user?.id,
                reviewed_at: new Date().toISOString(),
            })
            .eq("id", id);

        if (error) {
            toast.error("Failed to update request");
            console.error(error);
        } else {
            toast.success(`Request ${status.toLowerCase()}`);
            setRequests((prev) =>
                prev.map((req) =>
                    req.id === id
                        ? { ...req, status, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() }
                        : req
                )
            );
            setSelectedRequest(null);
        }
    };

    const handleSignOut = async () => {
        await signOut();
        router.push("/auth");
    };

    if (authLoading || isLoading) {
        return <DashboardSkeleton />;
    }

    if (!isAdmin) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <Card className="max-w-md w-full">
                    <CardHeader>
                        <CardTitle>Access Denied</CardTitle>
                        <CardDescription>
                            You don't have admin permissions to access this panel.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={handleSignOut} variant="outline" className="w-full">
                            <LogOut className="mr-2 h-4 w-4" />
                            Sign Out
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const stats = {
        total: requests.length,
        pending: requests.filter((r) => r.status === "Pending").length,
        approved: requests.filter((r) => r.status === "Approved").length,
        rejected: requests.filter((r) => r.status === "Rejected").length,
    };

    return (
        <div className="min-h-screen bg-background">
            {/* Header */}
            <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-sm">
                <div className="admin-container flex h-16 items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg gradient-primary">
                            <Shield className="h-5 w-5 text-primary-foreground" />
                        </div>
                        <div>
                            <h1 className="text-lg font-semibold">API Admin Panel</h1>
                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                        </div>
                    </div>
                    <Button variant="ghost" size="sm" onClick={handleSignOut}>
                        <LogOut className="mr-2 h-4 w-4" />
                        Sign Out
                    </Button>
                </div>
            </header>

            <main className="admin-container py-8">
                {/* Stats Cards */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                    <StatCard
                        title="Total Requests"
                        value={stats.total}
                        icon={<FileText className="h-4 w-4" />}
                        variant="default"
                    />
                    <StatCard
                        title="Pending"
                        value={stats.pending}
                        icon={<Clock className="h-4 w-4" />}
                        variant="pending"
                    />
                    <StatCard
                        title="Approved"
                        value={stats.approved}
                        icon={<CheckCircle className="h-4 w-4" />}
                        variant="success"
                    />
                    <StatCard
                        title="Rejected"
                        value={stats.rejected}
                        icon={<XCircle className="h-4 w-4" />}
                        variant="destructive"
                    />
                </div>

                {/* Main Content Tabs */}
                <Tabs defaultValue="requests" className="space-y-6">
                    <div className="flex items-center justify-between">
                        <TabsList>
                            <TabsTrigger value="requests" className="gap-2">
                                <FileText className="h-4 w-4" />
                                Requests
                            </TabsTrigger>
                            <TabsTrigger value="config" className="gap-2">
                                <Settings className="h-4 w-4" />
                                API Config
                            </TabsTrigger>
                        </TabsList>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                        >
                            <RefreshCw className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                            Refresh
                        </Button>
                    </div>

                    <TabsContent value="requests" className="space-y-4">
                        <RequestsTable
                            requests={requests}
                            onView={setSelectedRequest}
                        />
                    </TabsContent>

                    <TabsContent value="config">
                        <ApiConfigPanel />
                    </TabsContent>
                </Tabs>
            </main>

            {/* Request Detail Modal */}
            <RequestModal
                request={selectedRequest}
                onClose={() => setSelectedRequest(null)}
                onApprove={(id) => handleStatusUpdate(id, "Approved")}
                onReject={(id) => handleStatusUpdate(id, "Rejected")}
            />
        </div>
    );
}

function StatCard({
    title,
    value,
    icon,
    variant,
}: {
    title: string;
    value: number;
    icon: React.ReactNode;
    variant: "default" | "pending" | "success" | "destructive";
}) {
    const variantStyles = {
        default: "bg-card",
        pending: "bg-pending/10 border-pending/30",
        success: "bg-success/10 border-success/30",
        destructive: "bg-destructive/10 border-destructive/30",
    };

    const iconStyles = {
        default: "text-muted-foreground",
        pending: "text-pending",
        success: "text-success",
        destructive: "text-destructive",
    };

    return (
        <Card className={`${variantStyles[variant]} transition-all hover:shadow-card`}>
            <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-muted-foreground">{title}</p>
                        <p className="text-3xl font-bold tracking-tight">{value}</p>
                    </div>
                    <div className={`p-3 rounded-full bg-background ${iconStyles[variant]}`}>
                        {icon}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function RequestsTable({
    requests,
    onView,
}: {
    requests: ApiRequest[];
    onView: (request: ApiRequest) => void;
}) {
    if (requests.length === 0) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                    <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
                    <p className="text-muted-foreground">No API requests yet</p>
                </CardContent>
            </Card>
        );
    }

    return (
        <>
            {/* Desktop Table */}
            <div className="table-container hidden md:block">
                <table className="w-full">
                    <thead>
                        <tr className="border-b bg-muted/50">
                            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                                Sr. No
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                                Request ID
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                                Email
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                                Status
                            </th>
                            <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                                Date
                            </th>
                            <th className="px-4 py-3 text-right text-sm font-medium text-muted-foreground">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {requests.map((request, index) => (
                            <tr
                                key={request.id}
                                className="border-b last:border-0 hover:bg-muted/30 transition-colors animate-fade-in"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <td className="px-4 py-3 text-sm">{index + 1}</td>
                                <td className="px-4 py-3">
                                    <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                        {request.id.slice(0, 8)}...
                                    </code>
                                </td>
                                <td className="px-4 py-3 text-sm">{request.email}</td>
                                <td className="px-4 py-3">
                                    <StatusBadge status={request.status} />
                                </td>
                                <td className="px-4 py-3 text-sm text-muted-foreground">
                                    {new Date(request.created_at).toLocaleDateString()}
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onView(request)}
                                    >
                                        <Eye className="mr-2 h-4 w-4" />
                                        View
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Mobile Cards */}
            <div className="grid gap-4 md:hidden">
                {requests.map((request, index) => (
                    <Card
                        key={request.id}
                        className="animate-fade-in"
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        <CardContent className="pt-4">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <p className="font-medium text-sm">{request.email}</p>
                                    <code className="text-xs text-muted-foreground font-mono">
                                        {request.id.slice(0, 8)}...
                                    </code>
                                </div>
                                <StatusBadge status={request.status} />
                            </div>
                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                                <span>{new Date(request.created_at).toLocaleDateString()}</span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => onView(request)}
                                >
                                    <Eye className="mr-2 h-4 w-4" />
                                    View
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </>
    );
}

function StatusBadge({ status }: { status: RequestStatus }) {
    const variants = {
        Pending: "bg-pending/15 text-pending border-pending/30",
        Approved: "bg-success/15 text-success border-success/30",
        Rejected: "bg-destructive/15 text-destructive border-destructive/30",
    };

    return (
        <Badge variant="outline" className={variants[status]}>
            {status}
        </Badge>
    );
}

function DashboardSkeleton() {
    return (
        <div className="min-h-screen bg-background">
            <header className="border-b bg-card">
                <div className="admin-container flex h-16 items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg gradient-primary">
                            <Skeleton className="h-9 w-9 rounded-lg" />
                        </div>
                        <div className="space-y-1">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-3 w-24" />
                        </div>
                    </div>
                    <Skeleton className="h-9 w-24" />
                </div>
            </header>
            <main className="admin-container py-8">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
                    {[1, 2, 3, 4].map((i) => (
                        <Skeleton key={i} className="h-24 rounded-lg" />
                    ))}
                </div>
                <Skeleton className="h-96 rounded-lg" />
            </main>
        </div>
    );
}
