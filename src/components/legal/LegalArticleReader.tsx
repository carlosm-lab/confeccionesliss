"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

/* ── Props ────────────────────────────────────────────────────────────────── */
interface LegalArticleReaderProps {
  title: string;
  category?: string;
  date: string;
  readingTime: number;
  children: React.ReactNode;
}

/* ── Shared SVG icons ─────────────────────────────────────────────────────── */
const IconClose = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconBack = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const IconCal = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const IconClock = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

/* ── Component ────────────────────────────────────────────────────────────── */
export default function LegalArticleReader({
  title,
  category = "DOCUMENTOS LEGALES",
  date,
  readingTime,
  children,
}: LegalArticleReaderProps) {
  const router = useRouter();

  /**
   * Mark that the user is intentionally returning to /legal so that
   * LegalHubClient can skip the fade-in animations on the hub page
   * (avoiding the illusion of a page reload).
   */
  const handleClose = useCallback(() => {
    try {
      sessionStorage.setItem("liss_legal_return", "1");
    } catch {
      /* sessionStorage unavailable in some private-mode configurations */
    }
    router.push("/legal");
  }, [router]);

  /* ESC key → close modal (desktop) */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  const breadcrumbItems = [
    { label: "Inicio", href: "/" },
    { label: "Legal", href: "/legal" },
    { label: title },
  ];

  return (
    <div
      role="presentation"
      className="lg:fixed lg:inset-0 lg:z-[9999] lg:flex lg:items-center lg:justify-center lg:overflow-hidden lg:bg-[rgba(10,17,40,0.82)] lg:backdrop-blur-[8px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && window.innerWidth >= 1024) {
          handleClose();
        }
      }}
    >
      <div className="lg:relative lg:mx-3 lg:flex lg:max-h-[98vh] lg:w-full lg:max-w-[850px] lg:flex-col lg:overflow-hidden lg:rounded-[4px] lg:border lg:border-[#E2E8F0] lg:bg-white lg:shadow-[0_25px_60px_-12px_rgba(0,0,0,0.55)]">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Cerrar y volver a documentos legales"
          className="absolute top-5 right-5 z-20 hidden h-10 w-10 flex-shrink-0 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-md transition-all duration-300 hover:rotate-90 hover:border-red-200 hover:bg-red-50 hover:text-red-500 hover:shadow-red-100 lg:flex"
        >
          <IconClose />
        </button>

        <article
          itemScope
          itemType="https://schema.org/Article"
          className="mx-auto max-w-2xl px-4 pt-5 pb-20 sm:max-w-none sm:px-5 md:px-8 lg:mx-0 lg:min-h-0 lg:max-w-none lg:flex-1 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain lg:px-[72px] lg:pt-[20px] lg:pb-[60px] lg:[scrollbar-color:#CBD5E1_transparent] lg:[scrollbar-width:thin]"
        >
          <div className="mb-5 lg:mb-0 lg:pt-3 lg:pb-2">
            <Breadcrumb items={breadcrumbItems} className="justify-start" />
          </div>

          <header className="mb-8 border-b border-slate-200 pb-6 text-center lg:pt-3">
            <span
              className="mb-3 inline-block rounded-md bg-blue-50 px-3 py-1 text-[11px] font-bold tracking-widest text-blue-600 uppercase"
              itemProp="articleSection"
            >
              {category}
            </span>

            <h1
              className="mb-4 text-2xl leading-tight font-extrabold text-slate-900 sm:text-3xl lg:text-4xl"
              style={{ fontFamily: "'Inter', sans-serif" }}
              itemProp="headline"
            >
              {title}
            </h1>

            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-500 lg:gap-5">
              <time
                dateTime={date}
                itemProp="datePublished"
                className="flex items-center gap-1.5"
              >
                <IconCal />
                {date}
              </time>
              <span className="flex items-center gap-1.5">
                <IconClock />
                {readingTime} min lectura
              </span>
            </div>
          </header>

          <div
            itemProp="articleBody"
            className="space-y-6 text-slate-600"
            style={{
              fontSize: "1.05rem",
              lineHeight: 1.75,
              fontFamily: "'Georgia', 'Times New Roman', serif",
              overflowWrap: "anywhere",
              wordBreak: "break-word",
              minWidth: 0,
            }}
          >
            {children}
          </div>

          <footer className="mt-12 border-t border-slate-100 pt-6 lg:text-center">
            <Link
              href="/legal"
              className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800"
            >
              <IconBack />
              Volver a documentos legales
            </Link>
          </footer>
        </article>
      </div>
    </div>
  );
}
