"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { architecturalBrands, groupedBrands, type ArchitecturalBrand } from "@/lib/architectural-brands";

// Hover-with-intent timings: a short delay before opening so sweeping the
// navbar does not flash the panel, and a longer grace period on leave so
// diagonal pointer paths (or a brief overshoot) do not drop the menu.
const OPEN_DELAY = 90;
const CLOSE_DELAY = 260;

function isActive(pathname: string, href: string) {
  const base = href.replace(/\/$/, "") || "/";
  return pathname === base || (base !== "/" && pathname.startsWith(`${base}/`));
}

/**
 * One hover/focus dropdown in the main navigation. Each dropdown owns its
 * open state so Marble and Architectural surfaces can be opened independently.
 */
function NavDropdown({ label, menuId, active, onOpen, children }: { label: string; menuId: string; active?: boolean; onOpen?: () => void; children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  const clearTimers = useCallback(() => {
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null; }
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
  }, []);

  const closeNow = useCallback(() => {
    clearTimers();
    setOpen(false);
  }, [clearTimers]);

  const openDropdown = () => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null; }
    if (open || openTimer.current) return;
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      setOpen(true);
    }, OPEN_DELAY);
  };

  const closeDropdown = (delay: number = CLOSE_DELAY) => {
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null; }
    if (closeTimer.current) return;
    closeTimer.current = setTimeout(() => {
      closeTimer.current = null;
      setOpen(false);
    }, delay);
  };

  const toggleDropdown = () => {
    clearTimers();
    setOpen((current) => !current);
  };

  useEffect(() => {
    closeNow();
  }, [pathname, closeNow]);

  useEffect(() => {
    if (open) onOpenRef.current?.();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        triggerRef.current?.focus();
        closeNow();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) closeNow();
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open, closeNow]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return (
    <div
      className={`nav-dropdown ${open ? "is-open" : ""}`}
      ref={containerRef}
      onMouseEnter={openDropdown}
      onMouseLeave={() => closeDropdown()}
      onFocus={openDropdown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) closeDropdown(0);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`nav-dropdown__trigger ${active ? "is-active" : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={menuId}
        aria-current={active ? "true" : undefined}
        onClick={toggleDropdown}
      >
        {label} <span className="nav-dropdown__chevron" aria-hidden="true">⌄</span>
      </button>
      <div className="nav-dropdown__panel" id={menuId}>
        {children}
      </div>
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  // Menus render from the brands compiled into the site, then refresh from the
  // server the first time the surfaces menu opens, so a brand added in the
  // admin shows up without waiting for a deploy.
  const [brands, setBrands] = useState<ArchitecturalBrand[]>(architecturalBrands);
  const brandsRequested = useRef(false);

  const loadBrands = useCallback(() => {
    if (brandsRequested.current) return;
    brandsRequested.current = true;
    fetch("/api/brands/", { headers: { Accept: "application/json" } })
      .then((response) => response.ok ? response.json() : null)
      .then((data) => { if (Array.isArray(data?.brands) && data.brands.length) setBrands(data.brands); })
      .catch(() => { brandsRequested.current = false; });
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", mobileOpen);
    return () => document.body.classList.remove("menu-open");
  }, [mobileOpen]);

  useEffect(() => {
    if (mobileOpen) loadBrands();
  }, [mobileOpen, loadBrands]);

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/" aria-label="Crystal Stones home">
          <Image className="brand-logo brand-logo--horizontal" src="/images/brand/crystal-stones-horizontal-dark.png" alt="" width={660} height={168} priority />
          <Image className="brand-logo brand-logo--monogram" src="/images/brand/crystal-stones-monogram.png" alt="" width={120} height={123} priority />
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/architectural-surfaces/brands/techlam/" className={isActive(pathname, "/architectural-surfaces/brands/techlam/") ? "is-active" : undefined} aria-current={isActive(pathname, "/architectural-surfaces/brands/techlam/") ? "page" : undefined}>
            Techlam
          </Link>

          <NavDropdown label="Marble" menuId="marble-menu" active={isActive(pathname, "/marble/")}>
            <div className="nav-dropdown__list">
              <Link href="/marble/">
                <span><strong>Imported marble</strong><small>Italian, Turkish, Spanish, Greek and Portuguese varieties</small></span>
                <span aria-hidden="true">↗</span>
              </Link>
              <Link href="/marble/indian/">
                <span><strong>Indian marble</strong><small>Marble quarried and offered from India</small></span>
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
            <p className="nav-dropdown__note">Imported and Indian marble are kept in separate sections so origin and lot documents stay clear.</p>
          </NavDropdown>

          <NavDropdown label="Architectural surfaces" menuId="architectural-surfaces-menu" active={isActive(pathname, "/shop/sintered-stone/")} onOpen={loadBrands}>
            <Link className="nav-dropdown__overview" href="/shop/sintered-stone/">
              <span><strong>Browse all architectural surfaces</strong><small>{brands.map((brand) => brand.name).join(" · ")}</small></span>
              <span aria-hidden="true">↗</span>
            </Link>
            {groupedBrands(brands).map((group) => (
              <div className="nav-dropdown__group" key={group.slug}>
                <p className="nav-dropdown__group-title">{group.label}</p>
                <div className="nav-dropdown__list nav-dropdown__list--compact">
                  {group.brands.map((brand) => (
                    <Link href={brand.href} key={brand.slug}>
                      <span><strong>{brand.name}</strong></span>
                      <span aria-hidden="true">↗</span>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <p className="nav-dropdown__note">Brand references for discovery. Current range and availability are confirmed on enquiry.</p>
          </NavDropdown>

          <Link href="/all-materials/" className={isActive(pathname, "/all-materials/") ? "is-active" : undefined} aria-current={isActive(pathname, "/all-materials/") ? "page" : undefined}>
            All materials
          </Link>
        </nav>

        <div className="header-actions">
          <a className="header-phone" href="tel:+917093111580">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" />
            </svg>
            <span className="header-phone__text">
              <span className="header-phone__label">Talk to us</span>
              <span className="header-phone__number">+91 70931 11580</span>
            </span>
          </a>
          <Link className="button button-light header-cta" href="/requirement-builder/" aria-label="Plan a project">
            <span className="header-cta__full">Plan a project</span>
            <span className="header-cta__short">Enquire</span>
            <span aria-hidden="true">↗</span>
          </Link>
          <button
            type="button"
            className={`menu-toggle ${mobileOpen ? "is-open" : ""}`}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMobileOpen((current) => !current)}
          >
            <span className="menu-toggle__text">{mobileOpen ? "Close" : "Menu"}</span>
            <span className="menu-toggle__icon" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </div>

      <div className={`mobile-drawer ${mobileOpen ? "is-open" : ""}`} id="mobile-navigation" aria-hidden={!mobileOpen}>
        <div className="mobile-drawer__inner">
          <div className="mobile-drawer__primary">
            <p className="mobile-drawer__eyebrow">Explore</p>
            <Link href="/architectural-surfaces/brands/techlam/" className={isActive(pathname, "/architectural-surfaces/brands/techlam/") ? "is-active" : undefined} onClick={() => setMobileOpen(false)}>
              <span>Techlam</span><span aria-hidden="true">↗</span>
            </Link>
            <div className="mobile-drawer__group">
              <span className="mobile-drawer__group-title">Marble</span>
              <div className="mobile-drawer__group-links">
                <Link href="/marble/" className={isActive(pathname, "/marble/") && !isActive(pathname, "/marble/indian/") ? "is-active" : undefined} onClick={() => setMobileOpen(false)}>
                  <span>Imported marble</span><span aria-hidden="true">↗</span>
                </Link>
                <Link href="/marble/indian/" className={isActive(pathname, "/marble/indian/") ? "is-active" : undefined} onClick={() => setMobileOpen(false)}>
                  <span>Indian marble</span><span aria-hidden="true">↗</span>
                </Link>
              </div>
            </div>
            <Link href="/shop/sintered-stone/" onClick={() => setMobileOpen(false)}><span>Architectural surfaces</span><span aria-hidden="true">↗</span></Link>
            <Link href="/all-materials/" className={isActive(pathname, "/all-materials/") ? "is-active" : undefined} onClick={() => setMobileOpen(false)}>
              <span>All materials</span><span aria-hidden="true">↗</span>
            </Link>
          </div>

          <div className="mobile-drawer__brands">
            <p className="mobile-drawer__eyebrow">Surface brands</p>
            {groupedBrands(brands).map((group) => (
              <div className="mobile-drawer__brand-group" key={group.slug}>
                <span className="mobile-drawer__brand-group-title">{group.label}</span>
                <div>
                  {group.brands.map((brand) => (
                    <Link href={brand.href} key={brand.slug} onClick={() => setMobileOpen(false)}>{brand.name}</Link>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mobile-drawer__footer">
            <div>
              <span>Email</span>
              <a href="mailto:info@crystalstones.co.in">info@crystalstones.co.in</a>
              <span>Call or WhatsApp</span>
              <a href="tel:+917093111580">+91 70931 11580</a>
            </div>
            <Link className="button button-light" href="/requirement-builder/" onClick={() => setMobileOpen(false)}>
              Plan a project <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
