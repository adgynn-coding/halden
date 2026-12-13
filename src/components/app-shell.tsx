"use client";

import {
  IconCalendarClock,
  IconChartFunnel,
  IconLogout,
  IconPlus,
  IconUsers,
} from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { clearOfflineData } from "@/lib/offline/store";
import { HaldenLogo } from "./halden-logo";
import { OfflineStatusBar } from "./offline-status-bar";
import {
  PushNotificationsButton,
  PushNotificationsPanel,
} from "./push-notifications-control";
import { ThemeToggle } from "./theme-toggle";

const NAV_ITEMS = [
  {
    href: "/",
    label: "Relances",
    shortLabel: "Relances",
    icon: IconCalendarClock,
  },
  {
    href: "/prospects",
    label: "Prospects",
    shortLabel: "Prospects",
    icon: IconUsers,
  },
  {
    href: "/funnel",
    label: "Funnel",
    shortLabel: "Funnel",
    icon: IconChartFunnel,
  },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getHeaderTitle(pathname: string): string {
  if (pathname === "/") return "Relances";
  if (pathname === "/prospects/new") return "Nouveau prospect";
  if (pathname === "/prospects/import") return "Importer CSV";
  if (pathname.startsWith("/prospects/")) return "Fiche prospect";
  if (pathname === "/prospects") return "Prospects";
  if (pathname === "/funnel") return "Funnel";
  return "Halden";
}

export function AppShell({
  userName,
  children,
}: {
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [pushPanelOpen, setPushPanelOpen] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await clearOfflineData();
      await authClient.signOut();
      router.replace("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  const title = getHeaderTitle(pathname);
  const showAddButton = pathname !== "/prospects/new";

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[228px] lg:flex-col lg:border-r lg:border-hairline lg:bg-subtle">
        <div className="flex h-[60px] items-center border-b border-hairline px-5">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-ink"
          >
            <HaldenLogo size={22} />
            <span>Halden</span>
          </Link>
        </div>

        <nav aria-label="Navigation principale" className="flex-1 px-3 py-4">
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                      active
                        ? "bg-surface-hover text-ink"
                        : "text-ink-secondary row-interactive"
                    }`}
                  >
                    <Icon size={18} stroke={1.5} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-2 border-t border-hairline p-4">
          <p className="truncate px-1 text-xs text-ink-muted">{userName}</p>
          <div className="flex flex-col gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="btn-secondary inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium"
            >
              <IconLogout size={18} stroke={1.5} aria-hidden="true" />
              <span>{signingOut ? "Déconnexion..." : "Déconnexion"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main workspace column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-[228px]">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between gap-3 border-b border-hairline bg-canvas px-4 pt-[env(safe-area-inset-top)] lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="truncate font-display text-lg font-bold text-ink lg:text-xl">
              {title}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <PushNotificationsButton
              open={pushPanelOpen}
              onToggle={() => setPushPanelOpen((prev) => !prev)}
              subscribed={pushSubscribed}
            />
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
            {showAddButton ? (
              <Link
                href="/prospects/new"
                className="btn-primary inline-flex min-h-11 items-center gap-2 rounded-md px-3.5 text-sm font-medium"
              >
                <IconPlus size={18} stroke={1.5} aria-hidden="true" />
                <span className="hidden sm:inline">Nouveau prospect</span>
                <span className="sm:hidden">Ajouter</span>
              </Link>
            ) : null}
          </div>
        </header>

        <PushNotificationsPanel
          open={pushPanelOpen}
          onClose={() => setPushPanelOpen(false)}
          onSubscriptionChange={setPushSubscribed}
        />

        <OfflineStatusBar />

        {/* Content */}
        <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 pb-24 pt-6 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-20 flex border-t border-hairline bg-subtle pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = isRouteActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium ${
                active ? "bg-surface-hover text-ink" : "text-ink-muted"
              }`}
            >
              <Icon size={20} stroke={1.5} aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-label="Se déconnecter"
          className="flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-ink-muted"
        >
          <IconLogout size={20} stroke={1.5} aria-hidden="true" />
          <span>Sortir</span>
        </button>
      </nav>
    </div>
  );
}
