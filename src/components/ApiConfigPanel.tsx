"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Key,
  Plus,
  Trash2,
  Copy,
  CheckCircle,
  Loader2,
  AlertCircle,
  Settings,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ApiConfig {
  id: string;
  api_key: string;
  name: string;
  permissions: string[];
  rate_limit: number;
  is_active: boolean;
  created_at: string;
}

export default function ApiConfigPanel() {
  const { user } = useAuth();
  const [configs, setConfigs] = useState<ApiConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newConfig, setNewConfig] = useState({
    name: "",
    rate_limit: 1000,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetchConfigs();
  }, []);

  const fetchConfigs = async () => {
    const { data, error } = await supabase
      .from("api_configurations")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Failed to fetch API configurations");
      console.error(error);
    } else {
      setConfigs(data as ApiConfig[]);
    }
    setIsLoading(false);
  };

  const generateApiKey = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let key = "api_";
    for (let i = 0; i < 32; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  };

  const handleCreate = async () => {
    if (!newConfig.name.trim()) {
      toast.error("Please enter a name for the API key");
      return;
    }

    setIsCreating(true);
    const apiKey = generateApiKey();

    if (!user) {
      toast.error("You must be logged in");
      return;
    }

    const { data, error } = await supabase
      .from("api_configurations")
      .insert({
        name: newConfig.name,
        api_key: apiKey,
        rate_limit: newConfig.rate_limit,
        created_by: user.id,
        permissions: [] as string[],
      } as any)
      .select()
      .single();

    if (error) {
      toast.error("Failed to create API key");
      console.error(error);
    } else {
      toast.success("API key created successfully");
      setConfigs([data as ApiConfig, ...configs]);
      setShowCreateDialog(false);
      setNewConfig({ name: "", rate_limit: 1000 });
    }
    setIsCreating(false);
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    const { error } = await supabase
      .from("api_configurations")
      .update({ is_active: isActive })
      .eq("id", id);

    if (error) {
      toast.error("Failed to update API key");
    } else {
      setConfigs(configs.map((c) => (c.id === id ? { ...c, is_active: isActive } : c)));
      toast.success(isActive ? "API key activated" : "API key deactivated");
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("api_configurations").delete().eq("id", id);

    if (error) {
      toast.error("Failed to delete API key");
    } else {
      setConfigs(configs.filter((c) => c.id !== id));
      toast.success("API key deleted");
    }
  };

  const copyToClipboard = async (key: string, id: string) => {
    await navigator.clipboard.writeText(key);
    setCopiedId(id);
    toast.success("API key copied to clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">API Keys</h2>
          <p className="text-sm text-muted-foreground">
            Manage API keys and access configurations
          </p>
        </div>
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Key
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create API Key</DialogTitle>
              <DialogDescription>
                Generate a new API key for authentication
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  placeholder="e.g., Production API Key"
                  value={newConfig.name}
                  onChange={(e) =>
                    setNewConfig({ ...newConfig, name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate-limit">Rate Limit (requests/hour)</Label>
                <Input
                  id="rate-limit"
                  type="number"
                  value={newConfig.rate_limit}
                  onChange={(e) =>
                    setNewConfig({
                      ...newConfig,
                      rate_limit: parseInt(e.target.value) || 1000,
                    })
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setShowCreateDialog(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={isCreating}>
                {isCreating ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Key className="mr-2 h-4 w-4" />
                )}
                Generate Key
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {configs.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Settings className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground mb-4">No API keys configured</p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Key
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {configs.map((config, index) => (
            <Card
              key={config.id}
              className={`animate-fade-in ${!config.is_active ? "opacity-60" : ""}`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Key className="h-4 w-4 text-primary" />
                      {config.name}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Created {new Date(config.created_at).toLocaleDateString()}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={config.is_active ? "default" : "secondary"}
                      className={
                        config.is_active
                          ? "bg-success/15 text-success border-success/30"
                          : ""
                      }
                    >
                      {config.is_active ? "Active" : "Inactive"}
                    </Badge>
                    <Switch
                      checked={config.is_active}
                      onCheckedChange={(checked) =>
                        handleToggleActive(config.id, checked)
                      }
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs bg-muted px-3 py-2 rounded font-mono truncate">
                    {config.api_key}
                  </code>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyToClipboard(config.api_key, config.id)}
                  >
                    {copiedId === config.id ? (
                      <CheckCircle className="h-4 w-4 text-success" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    Rate limit: {config.rate_limit.toLocaleString()} req/hour
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleDelete(config.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Info Card */}
      <Card className="bg-accent/50 border-accent">
        <CardContent className="flex gap-3 pt-4">
          <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-medium text-foreground">API Key Security</p>
            <p className="text-muted-foreground mt-1">
              Keep your API keys secure and never expose them in client-side code.
              Rotate keys periodically for enhanced security.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
