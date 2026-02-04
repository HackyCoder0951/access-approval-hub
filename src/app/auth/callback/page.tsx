import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function OAuthCallbackDisabled() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="max-w-md w-full">
        <CardHeader>
          <CardTitle>Google Sign-in Disabled</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This application no longer supports Google OAuth. Please sign in using email and password, and complete MFA with your authenticator app.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
