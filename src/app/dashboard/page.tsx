"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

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
    ChevronDown,
} from "lucide-react";
import RequestModal from "@/components/RequestModal";
import ApiConfigPanel from "@/components/ApiConfigPanel";
import { getRequests, updateRequestStatus } from "@/actions/request-actions";
import { EarlyAccessRequest, EarlyAccessStatus } from "@/types";
import MFASetup from "@/components/MFASetup";
import { supabase } from "@/integrations/supabase/client";

export default function Dashboard() {
    const { user, isLoading: authLoading, isAdmin, signOut } = useAuth();
    const router = useRouter();
    const [requests, setRequests] = useState<EarlyAccessRequest[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedRequest, setSelectedRequest] = useState<EarlyAccessRequest | null>(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [requiresMFA, setRequiresMFA] = useState(false);

    // Confirmation Dialog State
    const [confirmState, setConfirmState] = useState<{
        open: boolean;
        title: string;
        description: string;
        action: () => Promise<void>;
    }>({
        open: false,
        title: "",
        description: "",
        action: async () => { },
    });

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/auth");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (user && isAdmin) {
            fetchRequests();
        } else if (user && !isAdmin && !authLoading) {
            setIsLoading(false); // Stop loading if checked and not admin
        }
    }, [user, isAdmin, authLoading]);

    useEffect(() => {
        // Check Authenticator Assurance Level to suggest enabling MFA
        const checkAAL = async () => {
            const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
            if (!error) {
                setRequiresMFA(data.currentLevel !== "aal2");
            }
        };
        if (user) checkAAL();
    }, [user]);

    const fetchRequests = async () => {
        setIsLoading(true);
        const res = await getRequests();
        if (res.success) {
            setRequests(res.data);
        } else {
            toast.error("Failed to fetch requests: " + res.error);
        }
        setIsLoading(false);
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        await fetchRequests();
        setIsRefreshing(false);
        toast.success("Requests refreshed");
    };

    const confirmStatusUpdate = (id: string, status: 'pending' | 'granted' | 'rejected') => {
        setConfirmState({
            open: true,
            title: `Confirm Update`,
            description: `Are you sure you want to change the status to ${status}?`,
            action: async () => {
                await handleStatusUpdate(id, status);
                setConfirmState(prev => ({ ...prev, open: false }));
            },
        });
    };

    const handleStatusUpdate = async (id: string, status: 'pending' | 'granted' | 'rejected') => {
        const res = await updateRequestStatus(id, status);

        if (res.success) {
            toast.success(`Request ${status}`);
            setRequests((prev) =>
                prev.map((req) =>
                    req._id === id
                        ? { ...req, status }
                        : req
                )
            );
            // Don't close the modal, just update the selected request if it matches
            if (selectedRequest && selectedRequest._id === id) {
                setSelectedRequest({ ...selectedRequest, status });
            }
        } else {
            toast.error("Failed to update request: " + res.error);
        }
    };

    const handleSignOut = async () => {
        await signOut();
        router.push("/auth");
    };

    if (authLoading || (isAdmin && isLoading)) {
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
        pending: requests.filter((r) => r.status === "pending").length,
        granted: requests.filter((r) => r.status === "granted").length,
        rejected: requests.filter((r) => r.status === "rejected").length,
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
                {requiresMFA && (
                    <div className="mb-6">
                        <MFASetup />
                    </div>
                )}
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
                        title="Granted"
                        value={stats.granted}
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
                            onStatusUpdate={(id, status) => Promise.resolve(confirmStatusUpdate(id, status))}
                        />
                    </TabsContent>

                    <TabsContent value="config">
                        <ApiConfigPanel />
                    </TabsContent>
                </Tabs>
            </main>

            <RequestModal
                request={selectedRequest}
                onClose={() => setSelectedRequest(null)}
                onApprove={(id) => Promise.resolve(confirmStatusUpdate(id, "granted"))}
                onReject={(id) => Promise.resolve(confirmStatusUpdate(id, "rejected"))}
                onStatusUpdate={(id, status) => confirmStatusUpdate(id, status)}
            />

            {/* Confirmation Dialog */}
            <AlertDialog open={confirmState.open} onOpenChange={(open) => setConfirmState(p => ({ ...p, open }))}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{confirmState.title}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {confirmState.description}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmState.action}>Confirm</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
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
    onStatusUpdate,
}: {
    requests: EarlyAccessRequest[];
    onView: (request: EarlyAccessRequest) => void;
    onStatusUpdate: (id: string, status: EarlyAccessStatus) => Promise<void>;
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
                                key={request._id || index}
                                className="border-b last:border-0 hover:bg-muted/30 transition-colors animate-fade-in"
                                style={{ animationDelay: `${index * 50}ms` }}
                            >
                                <td className="px-4 py-3 text-sm">{index + 1}</td>
                                <td className="px-4 py-3">
                                    <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                                        {(request._id || "").slice(0, 8)}...
                                    </code>
                                </td>
                                <td className="px-4 py-3 text-sm">{request.email}</td>
                                <td className="px-4 py-3">
                                    <StatusBadge
                                        status={request.status}
                                        onUpdate={(status) => onStatusUpdate(request._id, status)}
                                    />
                                </td>
                                <td className="px-4 py-3 text-sm text-muted-foreground">
                                    {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'N/A'}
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
                        key={request._id || index}
                        className="animate-fade-in"
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        <CardContent className="pt-4">
                            <div className="flex items-start justify-between mb-3">
                                <div>
                                    <p className="font-medium text-sm">{request.email}</p>
                                    <code className="text-xs text-muted-foreground font-mono">
                                        {(request._id || "").slice(0, 8)}...
                                    </code>
                                </div>
                                <StatusBadge
                                    status={request.status}
                                    onUpdate={(status) => onStatusUpdate(request._id, status)}
                                />
                            </div>
                            <div className="flex items-center justify-between text-sm text-muted-foreground">
                                <span>{request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'N/A'}</span>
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

function StatusBadge({
    status,
    onUpdate
}: {
    status: EarlyAccessStatus;
    onUpdate: (status: EarlyAccessStatus) => void;
}) {
    const variants = {
        pending: "bg-pending/15 text-pending border-pending/30 hover:bg-pending/25",
        granted: "bg-success/15 text-success border-success/30 hover:bg-success/25",
        rejected: "bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/25",
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Badge
                    variant="outline"
                    className={`${variants[status]} cursor-pointer gap-1 pr-1.5`}
                >
                    {status}
                    <ChevronDown className="h-3 w-3 opacity-50" />
                </Badge>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => onUpdate('pending')}>
                    Pending
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onUpdate('granted')}>
                    Granted
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onUpdate('rejected')}>
                    Rejected
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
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
