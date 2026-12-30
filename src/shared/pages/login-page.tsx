import { useNavigate } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { sanitizeRedirectTarget } from "@/lib/route-guard";
import { BrandMark } from "@/shared/components/brand-mark";
import { cn } from "@/lib/utils";

interface LoginPageProps {
  redirectTo?: string | undefined;
}

export function LoginPage({ redirectTo }: LoginPageProps) {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const usernameRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUsername = username.trim();
    const nextUsernameError = trimmedUsername.length === 0 ? "Enter your username" : null;
    const nextPasswordError = password.length === 0 ? "Enter your password" : null;

    setUsernameError(nextUsernameError);
    setPasswordError(nextPasswordError);

    if (nextUsernameError) {
      usernameRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const result = await signIn(trimmedUsername, password);
      if (!result.ok || !result.user) {
        setError(result.error ?? "Wrong username or password");
        return;
      }
      const target = sanitizeRedirectTarget(result.user.role, redirectTo);
      await navigate({ to: target });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-x-hidden bg-[#FFFDFB] px-4 py-8 sm:px-6 lg:px-10">
      {/* Subtle soft-pink corner gradients */}
      <div
        className="pointer-events-none fixed -left-28 -top-28 size-80 rounded-full bg-[#FFE4EC]/60 blur-3xl sm:size-96"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed -bottom-28 -right-28 size-80 rounded-full bg-[#FFE4EC]/60 blur-3xl sm:size-96"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[450px] flex-col items-center">
        {/* Logo & Tagline directly above the login card */}
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex items-center gap-3">
            <BrandMark variant="red" className="h-10 sm:h-11" />
            <div className="text-left leading-tight">
              <span className="block text-xl font-extrabold tracking-tight text-primary sm:text-2xl">
                SCOOP CLUB
              </span>
              <span className="block text-sm font-semibold text-primary/90">
                Kwality Wall&apos;s®
              </span>
            </div>
          </div>
          <p className="mt-2 text-xs font-medium tracking-wider text-muted-foreground uppercase sm:text-sm sm:normal-case sm:tracking-wide">
            Reward · Engage · Grow
          </p>
        </div>

        {/* Login Card */}
        <div className="w-full rounded-2xl border border-black/8 bg-white p-6 shadow-[0_18px_50px_-15px_rgba(228,0,43,0.10),0_6px_20px_-8px_rgba(0,0,0,0.06)] sm:p-8">
          <div className="text-center">
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Welcome Back!
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground sm:whitespace-nowrap">
              Sign in to access your Scoop Club dashboard
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="login-username">Username</Label>
              <div className="relative">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  ref={usernameRef}
                  id="login-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Enter username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (usernameError) setUsernameError(null);
                    if (error) setError(null);
                  }}
                  disabled={submitting}
                  aria-invalid={Boolean(usernameError)}
                  className={cn(
                    "h-11 pl-10",
                    usernameError && "border-destructive focus-visible:ring-destructive",
                  )}
                  required
                />
              </div>
              {usernameError ? (
                <p className="text-xs font-medium text-destructive">{usernameError}</p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  ref={passwordRef}
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                    if (error) setError(null);
                  }}
                  disabled={submitting}
                  aria-invalid={Boolean(passwordError)}
                  className={cn(
                    "h-11 pl-10 pr-11",
                    passwordError && "border-destructive focus-visible:ring-destructive",
                  )}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  disabled={submitting}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {passwordError ? (
                <p className="text-xs font-medium text-destructive">{passwordError}</p>
              ) : null}
            </div>

            {error ? (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive"
              >
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <Button
              type="submit"
              className="h-11 w-full text-sm font-semibold shadow-sm"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Signing In...
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-muted-foreground">
          Together We Scoop More! · Mock Demo Authentication
        </p>
      </div>
    </div>
  );
}
