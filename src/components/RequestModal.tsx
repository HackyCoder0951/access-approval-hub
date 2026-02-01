"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, XCircle, Clock, Mail, Hash, FileText, Calendar, Loader2 } from "lucide-react";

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

interface RequestModalProps {
  request: ApiRequest | null;
  onClose: () => void;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}

export default function RequestModal({
  request,
  onClose,
  onApprove,
  onReject,
}: RequestModalProps) {
  const [isProcessing, setIsProcessing] = useState<"approve" | "reject" | null>(null);

  if (!request) return null;

  const handleApprove = async () => {
    setIsProcessing("approve");
    await onApprove(request.id);
    setIsProcessing(null);
  };

  const handleReject = async () => {
    setIsProcessing("reject");
    await onReject(request.id);
    setIsProcessing(null);
  };

  const statusConfig = {
    Pending: {
      icon: <Clock className="h-4 w-4" />,
      className: "bg-pending/15 text-pending border-pending/30",
    },
    Approved: {
      icon: <CheckCircle className="h-4 w-4" />,
      className: "bg-success/15 text-success border-success/30",
    },
    Rejected: {
      icon: <XCircle className="h-4 w-4" />,
      className: "bg-destructive/15 text-destructive border-destructive/30",
    },
  };

  return (
    <Dialog open={!!request} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg animate-scale-in">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            Request Details
          </DialogTitle>
          <DialogDescription>
            Review and manage this API access request
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Status */}
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">Status</span>
            <Badge
              variant="outline"
              className={`${statusConfig[request.status].className} gap-1.5`}
            >
              {statusConfig[request.status].icon}
              {request.status}
            </Badge>
          </div>

          <Separator />

          {/* Request Info */}
          <div className="space-y-3">
            <InfoRow
              icon={<Hash className="h-4 w-4" />}
              label="Request ID"
              value={
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                  {request.id}
                </code>
              }
            />
            <InfoRow
              icon={<Mail className="h-4 w-4" />}
              label="Email"
              value={request.email}
            />
            <InfoRow
              icon={<Calendar className="h-4 w-4" />}
              label="Submitted"
              value={new Date(request.created_at).toLocaleString()}
            />
            {request.reason && (
              <InfoRow
                icon={<FileText className="h-4 w-4" />}
                label="Reason"
                value={request.reason}
              />
            )}
          </div>

          {/* Metadata */}
          {Object.keys(request.metadata).length > 0 && (
            <>
              <Separator />
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  Metadata
                </p>
                <pre className="text-xs bg-muted p-3 rounded-lg overflow-x-auto">
                  {JSON.stringify(request.metadata, null, 2)}
                </pre>
              </div>
            </>
          )}

          {/* Review Info */}
          {request.reviewed_at && (
            <>
              <Separator />
              <InfoRow
                icon={<Clock className="h-4 w-4" />}
                label="Reviewed"
                value={new Date(request.reviewed_at).toLocaleString()}
              />
            </>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {request.status === "Pending" ? (
            <>
              <Button
                variant="outline"
                onClick={handleReject}
                disabled={!!isProcessing}
                className="border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground"
              >
                {isProcessing === "reject" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="mr-2 h-4 w-4" />
                )}
                Reject
              </Button>
              <Button
                onClick={handleApprove}
                disabled={!!isProcessing}
                className="bg-success hover:bg-success/90 text-success-foreground"
              >
                {isProcessing === "approve" ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="mr-2 h-4 w-4" />
                )}
                Approve
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="text-muted-foreground mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className="text-sm mt-0.5 break-all">{value}</div>
      </div>
    </div>
  );
}
