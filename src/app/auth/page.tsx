"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Shield, AlertCircle } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

const authSchema = z.object({
    email: z.string().email("Please enter a valid email address"),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

export default function Auth() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [mfaRequired, setMfaRequired] = useState(false);
    const [factorId, setFactorId] = useState<string | null>(null);
    const [challengeId, setChallengeId] = useState<string | null>(null);
    const [otp, setOtp] = useState("");
    const router = useRouter();
    const { signIn, user } = useAuth();

    // Redirect if already logged in
    if (user) {
        router.push("/dashboard");
        return null;
    }

    const validateInput = () => {
        const result = authSchema.safeParse({ email, password });
        if (!result.success) {
            setError(result.error.issues[0].message);
            return false;
        }
        return true;
    };

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!validateInput()) return;

        setIsLoading(true);
        const { error } = await signIn(email, password);

        if (error) {
            setIsLoading(false);
            if (error.message.includes("Invalid login credentials")) {
                setError("Invalid email or password. Please try again.");
            } else if (error.message.includes("Email not confirmed")) {
                setError("Please verify your email before signing in.");
            } else {
                setError(error.message);
            }
        } else {
            // Check if MFA upgrade is required
            const { data: aal, error: aalErr } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
            if (!aalErr && aal.nextLevel === "aal2") {
                // If the user has a verified factor, challenge it; otherwise continue to dashboard to set up MFA
                const { data: factors } = await supabase.auth.mfa.listFactors();
                const totp = (factors?.totp || []).find((f: any) => f.status === "verified");
                const phone = (factors?.phone || []).find((f: any) => f.status === "verified");
                const chosen = totp || phone || null;
                if (chosen) {
                    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({ factorId: chosen.id } as any);
                    if (!chErr && challenge) {
                        setFactorId(chosen.id);
                        setChallengeId(challenge.id);
                        setMfaRequired(true);
                        setIsLoading(false);
                        return; // stay on page for OTP step
                    }
                }
            }
            setIsLoading(false);
            router.push("/dashboard");
        }
    };

    const submitMFA = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!factorId || !challengeId || otp.length < 6) return;
        setIsLoading(true);
        setError(null);
        const { error } = await supabase.auth.mfa.verify({
            factorId,
            challengeId,
            code: otp,
        } as any);
        setIsLoading(false);
        if (error) {
            setError(error.message || "Invalid code. Please try again.");
            return;
        }
        router.push("/dashboard");
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-md animate-fade-in">
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="p-3 rounded-xl gradient-primary">
                        <Shield className="h-8 w-8 text-primary-foreground" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">API Admin</h1>
                        <p className="text-sm text-muted-foreground">Request Management Panel</p>
                    </div>
                </div>

                <Card className="shadow-elevated border-0">
                    <CardHeader className="space-y-1 pb-4">
                        <CardTitle className="text-xl">Welcome</CardTitle>
                        <CardDescription>
                            Sign in to access the admin panel
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {!mfaRequired ? (
                            <form onSubmit={handleSignIn} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="signin-email">Email</Label>
                                    <Input
                                        id="signin-email"
                                        type="email"
                                        placeholder="admin@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        autoComplete="email"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="signin-password">Password</Label>
                                    <Input
                                        id="signin-password"
                                        type="password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        required
                                        autoComplete="current-password"
                                    />
                                </div>

                                {error && (
                                    <Alert variant="destructive" className="animate-fade-in">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription>{error}</AlertDescription>
                                    </Alert>
                                )}

                                <Button type="submit" className="w-full" disabled={isLoading}>
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Signing in...
                                        </>
                                    ) : (
                                        "Sign In"
                                    )}
                                </Button>
                            </form>
                        ) : (
                            <form onSubmit={submitMFA} className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Enter your 2FA code</Label>
                                    <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                                        <InputOTPGroup>
                                            {Array.from({ length: 6 }).map((_, i) => (
                                                <InputOTPSlot key={i} index={i} />
                                            ))}
                                        </InputOTPGroup>
                                    </InputOTP>
                                </div>

                                {error && (
                                    <Alert variant="destructive" className="animate-fade-in">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertDescription>{error}</AlertDescription>
                                    </Alert>
                                )}

                                <Button type="submit" className="w-full" disabled={isLoading || otp.length < 6}>
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Verifying...
                                        </>
                                    ) : (
                                        "Verify and Continue"
                                    )}
                                </Button>
                            </form>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
