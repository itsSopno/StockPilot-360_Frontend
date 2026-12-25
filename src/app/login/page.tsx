import type { Metadata } from "next";
import { BrandMark } from "@/components/brand-mark";
import { LoginView } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to StockPilot 360 to manage warehouse inventory.",
};

export default function LoginPage() {
  return (
    <div className="min-h-svh flex flex-col bg-stone-50 text-ink-900">
      <header className="mx-auto flex h-[72px] w-full max-w-[1120px] items-center px-6 md:px-10 lg:px-12">
        <BrandMark tone="light" href="/" />
      </header>

      <main className="mx-auto flex w-full max-w-[1120px] flex-1 items-center px-6 pt-4 pb-16 md:px-10 lg:px-12 lg:pt-0 lg:pb-24">
        <LoginView />
      </main>
    </div>
  );
}
