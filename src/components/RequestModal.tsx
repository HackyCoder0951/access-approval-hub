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
import { CheckCircle, XCircle, Clock, Mail, Hash, FileText, Calendar, Loader2, ChevronDown } from "lucide-react";
import { EarlyAccessRequest, EarlyAccessStatus } from "@/types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface RequestModalProps {
  request: EarlyAccessRequest | null;
  onClose: () => void;
  onApprove: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
  onStatusUpdate?: (id: string, status: EarlyAccessStatus) => void;
}

export default function RequestModal({
  request,
  onClose,
  onApprove,
  onReject,
  onStatusUpdate,
}: RequestModalProps) {
  const [isProcessing, setIsProcessing] = useState<"approve" | "reject" | null>(null);

  if (!request) return null;

  const handleApprove = async () => {
    setIsProcessing("approve");
    await onApprove(request._id);
    setIsProcessing(null);
  };

  const handleReject = async () => {
    setIsProcessing("reject");
    await onReject(request._id);
    setIsProcessing(null);
  };

  const statusConfig = {
    pending: {
      label: "Pending",
      icon: <Clock className="h-4 w-4" />,
      className: "bg-pending/15 text-pending border-pending/30",
    },
    granted: {
      label: "Granted",
      icon: <CheckCircle className="h-4 w-4" />,
      className: "bg-success/15 text-success border-success/30",
    },
    rejected: {
      label: "Rejected",
      icon: <XCircle className="h-4 w-4" />,
      className: "bg-destructive/15 text-destructive border-destructive/30",
    },
  };

  const config = statusConfig[request.status] || statusConfig.pending;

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
            {onStatusUpdate ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Badge
                    variant="outline"
                    className={`${config.className} gap-1.5 cursor-pointer hover:opacity-80`}
                  >
                    {config.icon}
                    {config.label}
                    <ChevronDown className="h-3 w-3 ml-1 opacity-50" />
                  </Badge>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onStatusUpdate(request._id, 'pending')}>
                    <Clock className="mr-2 h-4 w-4" />
                    Pending
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onStatusUpdate(request._id, 'granted')}>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Granted
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onStatusUpdate(request._id, 'rejected')}>
                    <XCircle className="mr-2 h-4 w-4" />
                    Rejected
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Badge
                variant="outline"
                className={`${config.className} gap-1.5`}
              >
                {config.icon}
                {config.label}
              </Badge>
            )}
          </div>

          <Separator />

          {/* Request Info */}
          <div className="space-y-3">
            <InfoRow
              icon={<Hash className="h-4 w-4" />}
              label="Request ID"
              value={
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono">
                  {request._id}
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
              value={new Date(request.createdAt).toLocaleString()}
            />
            <InfoRow
              icon={<FileText className="h-4 w-4" />}
              label="Description"
              value={request.description}
            />
            <InfoRow
              icon={<FileText className="h-4 w-4" />}
              label="Frustration"
              value={request.frustration}
            />
            <InfoRow
              icon={<FileText className="h-4 w-4" />}
              label="Tracking"
              value={request.trackingMethod}
            />
            {request.feedback && (
              <InfoRow
                icon={<FileText className="h-4 w-4" />}
                label="Feedback"
                value={request.feedback}
              />
            )}
          </div>



        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          {request.status === "pending" ? (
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
                Grant Access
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
