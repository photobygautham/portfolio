"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { id: "home", href: "/#home", label: "Home" },
  { id: "featured", href: "/#featured", label: "Featured Work" },
  { id: "galleries", href: "/#galleries", label: "Galleries" },
  { id: "about", href: "/#about", label: "About" },
  { id: "contact", href: "/#contact", label: "Contact" },
] as const;

export function PublicNav({
  navTitle,
  logoUrl,
  fallbackTitle,
}: {
  navTitle: string;
  logoUrl: string | null;
  fallbackTitle: string;
}) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState<string>("home");

  React.useEffect(() => {
    if (pathname !== "/") return;

    const sectionIds = NAV_LINKS.map((item) => item.id);
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: [0.05, 0.25, 0.5] }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [pathname]);

  const isLinkActive = (id: string) => {
    if (pathname?.startsWith("/galleries") || pathname?.startsWith("/albums")) {
      return id === "galleries";
    }
    if (pathname === "/about") return id === "about";
    if (pathname === "/contact") return id === "contact";
    if (pathname === "/") return activeSection === id;
    return false;
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/50 bg-background/80 backdrop-blur-md">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6"
        aria-label="Main navigation"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-opacity hover:opacity-75"
        >
          {logoUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={navTitle || fallbackTitle}
              className="h-8 w-auto max-w-[140px] object-contain"
            />
          )}
          {navTitle.trim().length > 0 && (
            <span
              className="text-sm font-semibold tracking-tight"
              style={{ fontFamily: "var(--font-nav-title, var(--font-sans))" }}
            >
              {navTitle}
            </span>
          )}
        </Link>

        {/* Desktop nav */}
        <ul className="hidden items-center gap-6 md:flex" role="list">
          {NAV_LINKS.map(({ id, href, label }) => {
            const active = isLinkActive(id);
            return (
              <li key={id}>
                <Link
                  href={href}
                  className={`text-sm transition-colors hover:text-foreground ${
                    active ? "font-medium text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle colour scheme"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            <Sun className="h-4 w-4 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute h-4 w-4 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          </Button>

          {/* Mobile hamburger */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((p) => !p)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="border-t border-border/50 md:hidden">
          <ul className="flex flex-col gap-3 px-4 py-3" role="list">
            {NAV_LINKS.map(({ id, href, label }) => {
              const active = isLinkActive(id);
              return (
                <li key={id}>
                  <Link
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className={`block py-1 text-sm transition-colors hover:text-foreground ${
                      active ? "font-medium text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </header>
  );
}
