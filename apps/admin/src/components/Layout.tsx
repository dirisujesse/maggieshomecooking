import { NavLink, Outlet } from "react-router";
import markUrl from "@maggies/brand/assets/mark.svg?url";
import wordmarkUrl from "@maggies/brand/assets/wordmark.svg?url";
import { Icon, type IconName } from "./Icon";
import { useApp } from "../app-context";

interface Item {
  to: string;
  label: string;
  icon: IconName;
  badge?: number;
  end?: boolean;
}

export function Layout() {
  const { me, error } = useApp();
  const sections: { label?: string; items: Item[] }[] = [
    { items: [{ to: "/", label: "Overview", icon: "home", end: true }] },
    {
      label: "Content",
      items: [
        { to: "/posts", label: "Posts", icon: "posts" },
        { to: "/youtube", label: "YouTube sync", icon: "youtube", badge: me?.counts.youtubeQueue },
        { to: "/collections", label: "Collections", icon: "grid" },
        { to: "/media", label: "Media library", icon: "image" },
      ],
    },
    {
      label: "Money",
      items: [
        { to: "/sponsorships", label: "Sponsorships", icon: "trend" },
        { to: "/shop", label: "Shop & orders", icon: "bag" },
        { to: "/supporters", label: "Supporters", icon: "heart" },
      ],
    },
    {
      label: "Audience",
      items: [
        { to: "/newsletter", label: "Newsletter", icon: "mail" },
        { to: "/settings", label: "Settings", icon: "gear" },
      ],
    },
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <NavLink to="/" className="sidebar__brand" aria-label="Studio overview">
          <img src={markUrl} alt="" width={38} height={38} />
          <span>
            <img src={wordmarkUrl} alt="Maggie’s Home Cooking" width={95} height={38} />
            <span className="sidebar__studio">STUDIO</span>
          </span>
        </NavLink>
        <nav className="ad-nav" aria-label="Admin">
          {sections.map((section) => (
            <div key={section.label ?? "top"} className="ad-nav__section">
              {section.label && <span className="ad-nav__label">{section.label.toUpperCase()}</span>}
              {section.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end}>
                  <Icon name={item.icon} />
                  {item.label}
                  {item.badge ? <span className="badge">{item.badge}</span> : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar__user">
          <span className="avatar" aria-hidden="true">
            {(me?.ownerName ?? "M").charAt(0)}
          </span>
          <span>
            <strong>{me?.ownerName ?? "…"}</strong>
            <small title={me?.email}>Owner</small>
          </span>
        </div>
      </aside>
      <main className="main">
        {error && !me ? (
          <div className="panel panel--pad">
            <h1 className="page-title">Can’t reach the studio</h1>
            <p className="error-text">{error}</p>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}
