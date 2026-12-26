import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@heroui/react";
import { BrandMark } from "@/components/brand-mark";
import { HeroLedger } from "@/components/hero-ledger";

const HERO_IMAGE_ALT =
  "Warehouse storekeeper in a safety vest checking inventory on a tablet beside tall racks of cartons and grain sacks";

export default function HomePage() {
  return (
    <div className="min-h-svh flex flex-col bg-stone-100 text-ink-900">
      {/* Mobile top bar */}
      <header className="flex h-14 items-center justify-between bg-pine-950 px-6 sm:hidden">
        <BrandMark tone="dark" href="/" />
        <Link
          href="/login"
          className={buttonVariants({
            variant: "ghost",
            size: "sm",
            className:
              "h-8 rounded-[8px] px-3 text-[13px] font-medium text-dark-ink-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-ink-100",
          })}
        >
          Sign in
        </Link>
      </header>

      {/* Mobile full-bleed hero image above the dark copy panel */}
      <div className="relative h-[260px] w-full overflow-hidden bg-pine-900 sm:hidden">
        <Image
          src="/hero.png"
          alt={HERO_IMAGE_ALT}
          fill
          preload
          sizes="100vw"
          className="object-cover object-[78%_32%]"
        />
      </div>

      {/* Hero dark section */}
      <section className="relative overflow-hidden bg-pine-950 text-dark-ink-100 sm:min-h-[580px] lg:min-h-[calc(100svh-140px)] lg:max-h-[760px]">
        {/* Desktop full-bleed hero image with calm pine scrim on the left */}
        <div className="absolute inset-0 hidden sm:block">
          <Image
            src="/hero.png"
            alt={HERO_IMAGE_ALT}
            fill
            preload
            sizes="100vw"
            className="object-cover object-[76%_36%]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(13,30,27,0.97) 0%, rgba(13,30,27,0.92) 32%, rgba(13,30,27,0.62) 48%, rgba(13,30,27,0.12) 63%, rgba(13,30,27,0) 74%)",
            }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(13,30,27,0.44) 0%, rgba(13,30,27,0) 20%, rgba(13,30,27,0) 76%, rgba(13,30,27,0.36) 100%)",
            }}
          />
        </div>

        {/* Desktop header resting on top of the scene with quiet high-contrast Sign in */}
        <header className="relative z-10 mx-auto hidden h-[72px] w-full max-w-[1280px] items-center justify-between px-6 sm:flex md:px-10 lg:px-12">
          <BrandMark tone="dark" href="/" />
          <Link
            href="/login"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className:
                "h-9 rounded-[8px] border border-dark-ink-100/30 bg-pine-950/75 px-4 text-[14px] font-medium text-dark-ink-100 backdrop-blur-[4px] hover:border-dark-ink-100/50 hover:bg-pine-950/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-ink-100",
            })}
          >
            Sign in
          </Link>
        </header>

        {/* Hero copy sitting on calm negative space */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-col justify-center px-6 pt-8 pb-8 sm:min-h-[420px] sm:pt-12 sm:pb-32 md:px-10 lg:min-h-[500px] lg:px-12 lg:pt-16 lg:pb-36">
          <div className="max-w-[520px]">
            <h1 className="sp-enter text-[40px] leading-[1.06] font-medium tracking-[-0.025em] text-dark-ink-100 sm:text-[50px] lg:text-[56px] lg:leading-[1.04] lg:tracking-[-0.03em]">
              Your warehouse, counted to the last carton
            </h1>

            <p className="sp-enter-delay-1 mt-4 max-w-[32rem] text-[15px] leading-[1.55] text-dark-ink-300 sm:mt-5 sm:text-[18px] sm:leading-[1.5]">
              <span className="sm:hidden">
                Receive, reserve, transfer and value stock
              </span>
              <span className="hidden sm:inline">
                Receive, reserve, transfer and value stock across every
                warehouse
              </span>
            </p>

            <div className="sp-enter-delay-2 mt-7 flex items-center gap-4 sm:mt-8">
              <Link
                href="/register"
                className={buttonVariants({
                  variant: "primary",
                  size: "lg",
                  className:
                    "h-12 w-full rounded-[8px] bg-dark-ink-100 px-6 text-[15px] font-medium text-pine-950 shadow-none hover:bg-[#e7e4dc] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-ink-100 sm:h-11 sm:w-auto sm:text-[14px]",
                })}
              >
                Create organization
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping stock movement ledger band */}
      <main className="relative z-20 flex-1 bg-stone-100">
        <div className="mx-auto w-full max-w-[1280px] px-6 sm:-mt-20 md:px-10 lg:-mt-24 lg:px-12">
          <HeroLedger />

          <footer className="flex flex-col gap-1 border-t border-ink-900/10 py-6 text-[12px] leading-4 text-ink-500 sm:flex-row sm:items-center sm:justify-between sm:border-t-0 sm:py-6">
            <span>Sample data</span>
            <span>Multi-warehouse inventory management</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
