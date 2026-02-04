"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Loader2, ShieldCheck, AlertCircle } from "lucide-react";

type FactorStatus = "unverified" | "verified";

export default function MFASetup() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [hasVerifiedFactor, setHasVerifiedFactor] = useState<boolean>(false);

  useEffect(() => {
    // On mount, check if user already has a verified factor
    const checkFactors = async () => {
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (!error) {
        const hasVerified = (data.totp?.some((f) => f.status === "verified") || false) ||
          (data.phone?.some((f) => f.status === "verified") || false);
        setHasVerifiedFactor(!!hasVerified);
      }
    };
    checkFactors();
  }, []);

  const startEnrollment = async () => {
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "Authenticator app",
      } as any);
      if (error) throw error;

      setFactorId(data.id);
      setQrCode(data.totp?.qr_code ?? null);
    } catch (e: any) {
      setError(e?.message || "Failed to start MFA enrollment");
    } finally {
      setLoading(false);
    }
  };

  const verifyEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId || otp.length < 6) return;
    setError(null);
    setSuccess(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: otp,
      } as any);
      if (error) throw error;
      setSuccess("Two-factor authentication enabled successfully.");
      setHasVerifiedFactor(true);
      setFactorId(null);
      setQrCode(null);
      setOtp("");
    } catch (e: any) {
      setError(e?.message || "Verification failed. Check the code and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-dashed">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-success" />
          Protect your account with 2FA
        </CardTitle>
        <CardDescription>
          Add an extra layer of security by enabling time-based one-time passwords (TOTP).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert>
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {!hasVerifiedFactor && !factorId && (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              You don’t have two-factor authentication enabled yet.
            </p>
            <Button onClick={startEnrollment} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Preparing enrollment...
                </>
              ) : (
                "Enable Authenticator App"
              )}
            </Button>
          </div>
        )}

        {factorId && (
          <form onSubmit={verifyEnrollment} className="space-y-4">
            {qrCode && (
              <div className="flex flex-col items-center gap-2">
                {/* Use plain img since the QR code is a data URL */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qrCode} alt="Scan QR code in your authenticator app" className="h-44 w-44" />
                <p className="text-xs text-muted-foreground text-center">
                  Scan this QR code with Google Authenticator, Authy, or a compatible app.
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label>Enter the 6-digit code</Label>
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {Array.from({ length: 6 }).map((_, i) => (
                    <InputOTPSlot key={i} index={i} />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={loading || otp.length < 6}>
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify and Enable"
                )}
              </Button>
              <Button type="button" variant="outline" disabled={loading} onClick={() => { setFactorId(null); setQrCode(null); setOtp(""); }}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {hasVerifiedFactor && !factorId && (
          <p className="text-sm text-muted-foreground">
            Two-factor authentication is enabled for your account.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
