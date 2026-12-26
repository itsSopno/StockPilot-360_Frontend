"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeSlash } from "@gravity-ui/icons";
import {
  Button,
  Card,
  FieldError,
  Form,
  Input,
  InputGroup,
  Label,
  TextField,
} from "@heroui/react";
import { useAuth } from "@/components/auth-provider";
import { ApiClientError } from "@/lib/api";

export function LoginView() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setForgotNotice(false);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      router.push("/dashboard");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("DemoPass@123");
    setError(null);
  };

  return (
    <div className="grid w-full grid-cols-1 items-center gap-12 lg:grid-cols-[1fr_420px] lg:gap-16">
      {/* Left context column */}
      <div className="flex flex-col items-start gap-6">
        <div className="flex flex-col gap-4">
          <h1 className="sp-enter max-w-[21ch] text-[32px] leading-[1.1] font-medium tracking-[-0.02em] text-ink-900 sm:text-[38px] lg:text-[42px] lg:tracking-[-0.025em]">
            Stock you can account for, warehouse by warehouse
          </h1>
          <p className="sp-enter-delay-1 max-w-[38ch] text-[15px] leading-[1.55] text-ink-700">
            Receive, reserve, transfer and value stock from one ledger
          </p>
        </div>

        <Link
          href="/register"
          className="sp-enter-delay-2 inline-flex h-10 items-center justify-center rounded-[8px] border border-ink-900/15 bg-paper px-5 text-[14px] font-medium text-ink-900 transition hover:border-ink-900/25 hover:bg-stone-100"
        >
          Create organization
        </Link>

        {/* Quick Demo Credentials */}
        <div className="sp-enter-delay-2 mt-2 w-full max-w-md rounded-[12px] border border-ink-900/10 bg-paper p-4">
          <p className="text-[11px] font-semibold tracking-wider text-ink-500 uppercase">
            Demo accounts (password: DemoPass@123)
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDemo("owner@apextraders.demo")}
              className="cursor-pointer rounded-[6px] border border-ink-900/12 bg-stone-50 px-2.5 py-1.5 text-[12px] font-medium text-ink-700 transition hover:border-teal-700/40 hover:text-teal-700"
            >
              Tenant A · Owner
            </button>
            <button
              type="button"
              onClick={() => fillDemo("finance@apextraders.demo")}
              className="cursor-pointer rounded-[6px] border border-ink-900/12 bg-stone-50 px-2.5 py-1.5 text-[12px] font-medium text-ink-700 transition hover:border-teal-700/40 hover:text-teal-700"
            >
              Finance Officer
            </button>
            <button
              type="button"
              onClick={() => fillDemo("owner@metroretail.demo")}
              className="cursor-pointer rounded-[6px] border border-ink-900/12 bg-stone-50 px-2.5 py-1.5 text-[12px] font-medium text-ink-700 transition hover:border-teal-700/40 hover:text-teal-700"
            >
              Tenant B · Owner
            </button>
          </div>
        </div>
      </div>

      {/* Right sign-in card */}
      <Card
        variant="default"
        className="sp-enter-delay-1 w-full border border-ink-900/10 bg-paper p-6 shadow-[0_1px_2px_rgba(13,30,27,0.04),0_8px_24px_rgba(13,30,27,0.06)] sm:p-8"
      >
        <Card.Header className="gap-1 p-0">
          <Card.Title className="text-[22px] leading-7 font-medium tracking-[-0.015em] text-ink-900">
            Sign in
          </Card.Title>
        </Card.Header>

        <Card.Content className="mt-6 gap-0 p-0">
          <Form
            onSubmit={handleSubmit}
            className="sp-login-form flex flex-col gap-5"
          >
            <TextField
              isRequired
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
              validate={(value) => {
                if (!value.trim()) return "Enter your email address";
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                  return "Enter a valid email address";
                }
                return null;
              }}
              className="flex flex-col gap-1.5"
            >
              <Label className="text-[13px] leading-5 font-medium text-ink-900">
                Email
              </Label>
              <Input
                fullWidth
                placeholder="name@company.com"
                className="h-11 rounded-[8px] border border-ink-900/16 bg-paper px-3.5 text-[14px] text-ink-900 placeholder:text-[#64706c]"
              />
              <FieldError className="text-[12px] leading-4 text-[#b42318]" />
            </TextField>

            <TextField
              isRequired
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              validate={(value) => {
                if (!value) return "Enter your password";
                return null;
              }}
              className="flex flex-col gap-1.5"
            >
              <Label className="text-[13px] leading-5 font-medium text-ink-900">
                Password
              </Label>
              <InputGroup
                fullWidth
                className="h-11 rounded-[8px] border border-ink-900/16 bg-paper"
              >
                <InputGroup.Input
                  placeholder="Enter your password"
                  className="h-full px-3.5 text-[14px] text-ink-900 placeholder:text-[#64706c]"
                />
                <InputGroup.Suffix>
                  <Button
                    type="button"
                    isIconOnly
                    variant="ghost"
                    size="sm"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onPress={() => setShowPassword((prev) => !prev)}
                    className="size-8 rounded-[6px] text-ink-500 hover:bg-stone-100 hover:text-ink-900"
                  >
                    {showPassword ? (
                      <EyeSlash className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </Button>
                </InputGroup.Suffix>
              </InputGroup>
              <FieldError className="text-[12px] leading-4 text-[#b42318]" />
            </TextField>

            {error && (
              <p
                role="alert"
                className="rounded-[8px] border border-rose-600/25 bg-rose-600/8 px-3.5 py-2.5 text-[13px] leading-5 text-rose-700 dark:text-rose-200"
              >
                {error}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              fullWidth
              isDisabled={submitting}
              className="mt-1 h-11 rounded-[8px] bg-teal-700 text-[14px] font-medium text-white shadow-none hover:bg-teal-800 active:scale-[0.98]"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </Button>

            <div className="flex items-center justify-between pt-0.5 text-[13px]">
              <button
                type="button"
                onClick={() => setForgotNotice(true)}
                className="cursor-pointer rounded-[4px] font-medium text-teal-700 hover:text-teal-800 hover:underline hover:underline-offset-4"
              >
                Forgot password?
              </button>
              <Link
                href="/register"
                className="font-medium text-ink-700 hover:text-teal-700 hover:underline hover:underline-offset-4"
              >
                Register org
              </Link>
            </div>

            {forgotNotice && (
              <p
                role="status"
                className="rounded-[8px] border border-ink-900/10 bg-stone-50 px-3.5 py-2.5 text-[13px] leading-5 text-ink-700"
              >
                Password reset emails require SMTP configuration in backend{" "}
                <code className="font-mono text-[12px]">.env</code>. For demo
                testing, use <code className="font-mono text-[12px]">DemoPass@123</code>.
              </p>
            )}
          </Form>
        </Card.Content>
      </Card>
    </div>
  );
}
