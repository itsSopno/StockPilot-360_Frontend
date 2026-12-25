"use client";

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

type NoticeState = "submitted" | "forgot" | "create-org" | null;

export function LoginView() {
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice("submitted");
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

        <Button
          variant="outline"
          size="md"
          onPress={() => setNotice("create-org")}
          className="sp-enter-delay-2 h-10 rounded-[8px] border border-ink-900/15 bg-white px-5 text-[14px] font-medium text-ink-900 hover:border-ink-900/25 hover:bg-[#edf1ef]"
        >
          Create organization
        </Button>

        {notice === "create-org" && (
          <p
            role="status"
            className="max-w-[38ch] rounded-[8px] border border-ink-900/10 bg-white px-4 py-3 text-[13px] leading-5 text-ink-700"
          >
            Organization onboarding will open here once registration API routes
            are connected
          </p>
        )}
      </div>

      {/* Right sign-in card */}
      <Card
        variant="default"
        className="sp-enter-delay-1 w-full border border-ink-900/10 bg-white p-6 shadow-[0_1px_2px_rgba(13,30,27,0.04),0_8px_24px_rgba(13,30,27,0.06)] sm:p-8"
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
              validate={(value) => {
                if (!value.trim()) {
                  return "Enter your email address";
                }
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
                className="h-11 rounded-[8px] border border-ink-900/16 bg-white px-3.5 text-[14px] text-ink-900 placeholder:text-[#64706c]"
              />
              <FieldError className="text-[12px] leading-4 text-[#b42318]" />
            </TextField>

            <TextField
              isRequired
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              minLength={8}
              validate={(value) => {
                if (!value) {
                  return "Enter your password";
                }
                if (value.length < 8) {
                  return "Password must be at least 8 characters";
                }
                return null;
              }}
              className="flex flex-col gap-1.5"
            >
              <Label className="text-[13px] leading-5 font-medium text-ink-900">
                Password
              </Label>
              <InputGroup
                fullWidth
                className="h-11 rounded-[8px] border border-ink-900/16 bg-white"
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
                    className="size-8 rounded-[6px] text-ink-500 hover:bg-[#edf1ef] hover:text-ink-900"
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

            <Button
              type="submit"
              variant="primary"
              fullWidth
              className="mt-1 h-11 rounded-[8px] bg-teal-700 text-[14px] font-medium text-white shadow-none hover:bg-teal-800 active:scale-[0.98]"
            >
              Sign in
            </Button>

            <div className="flex items-center justify-start pt-0.5">
              <button
                type="button"
                onClick={() => setNotice("forgot")}
                className="cursor-pointer rounded-[4px] text-[13px] leading-5 font-medium text-teal-700 outline-none transition-colors duration-150 hover:text-teal-800 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Forgot password?
              </button>
            </div>

            {notice === "submitted" && (
              <p
                role="status"
                className="rounded-[8px] border border-ink-900/10 bg-[#f4f7f5] px-3.5 py-2.5 text-[13px] leading-5 text-ink-700"
              >
                Sign-in request validated locally. Connect the backend auth
                endpoint to complete login.
              </p>
            )}

            {notice === "forgot" && (
              <p
                role="status"
                className="rounded-[8px] border border-ink-900/10 bg-[#f4f7f5] px-3.5 py-2.5 text-[13px] leading-5 text-ink-700"
              >
                Password reset links will be sent once email recovery is wired
                to the backend
              </p>
            )}
          </Form>
        </Card.Content>
      </Card>
    </div>
  );
}
