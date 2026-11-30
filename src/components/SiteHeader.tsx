"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Graph, List, X } from "@phosphor-icons/react";
import { isActiveRoute } from "@/lib/navigation";
import { SearchForm } from "./SearchForm";

const NAV = [
  { href: "/leaderboard/", label: "Leaderboard" },
  { href: "/models/", label: "Models" },
  { href: "/families/", label: "Families" },
  { href: "/methodology/", label: "Methodology" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = NAV.map((item) => {
    const active = isActiveRoute(pathname, item.href);
    return (
      <a
        key={item.href}
        className="nav-link"
        href={item.href}
        aria-current={active ? "page" : undefined}
      >
        {item.label}
      </a>
    );
  });

  return (
    <header className="site-header">
      <div className="site-shell site-header__inner">
        <a className="brand" href="/" aria-label="Heretic Directory home">
          <span className="brand__mark" aria-hidden="true">
            <Graph size={21} weight="bold" />
          </span>
          <span className="brand__name">
            Heretic <span>Directory</span>
          </span>
          <span className="brand__note">Conversion evidence index</span>
        </a>

        <nav className="desktop-nav" aria-label="Primary">
          {links}
        </nav>

        <div className="header-search">
          <SearchForm />
        </div>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X size={20} weight="bold" aria-hidden="true" />
          ) : (
            <List size={21} weight="bold" aria-hidden="true" />
          )}
        </button>
      </div>

      <nav
        className="mobile-nav"
        id="mobile-navigation"
        aria-label="Mobile primary"
        hidden={!menuOpen}
      >
        <div className="site-shell mobile-nav__inner">{links}</div>
      </nav>
    </header>
  );
}
