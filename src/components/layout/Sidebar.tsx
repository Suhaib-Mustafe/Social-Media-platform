import { useState } from "react";
import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/cn";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { primaryNav, secondaryNav, type NavItem } from "./navigation";

function NavRow({
  item,
  collapsed,
  unread,
}: {
  item: NavItem;
  collapsed: boolean;
  unread: number;
}) {
  const { t } = useI18n();
  const Icon = item.icon;
  const showBadge = item.badge === "notifications" && unread > 0;

  return (
    <NavLink
      to={item.to}
      end={item.end}
      title={collapsed ? t(item.label) : undefined}
      className={({ isActive }) =>
        cn(
          "group relative flex h-11 items-center gap-3 rounded-xl px-3 text-[0.8125rem] font-bold transition-colors",
          "justify-center lg:justify-start",
          collapsed && "lg:justify-center lg:px-0",
          isActive
            ? "bg-brand-950 text-white shadow-sm"
            : "text-muted hover:bg-brand-950/[0.045] hover:text-brand-950",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
            <Icon
              className={cn("h-[1.15rem] w-[1.15rem]", isActive ? "text-accent" : "text-current")}
              strokeWidth={isActive ? 2.2 : 2}
            />
            {showBadge && (
              <span className="absolute -right-2 -top-1.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.5625rem] font-extrabold text-brand-950 ring-2 ring-cream lg:hidden">
                {unread > 9 ? "9+" : unread}
              </span>
            )}
          </span>
          <span className={cn("hidden truncate lg:block", collapsed && "lg:hidden")}>
            {t(item.label)}
          </span>
          {showBadge && (
            <span
              className={cn(
                "ml-auto hidden min-h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.625rem] font-extrabold lg:flex",
                isActive ? "bg-accent text-brand-950" : "bg-brand-800 text-white",
                collapsed && "lg:hidden",
              )}
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export function Sidebar() {
  const { profile, user } = useAuth();
  const { t } = useI18n();
  const { count } = useUnreadNotifications(user?.id ?? null);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("wadaag.sidebar") === "collapsed");

  function toggle() {
    setCollapsed((value) => {
      localStorage.setItem("wadaag.sidebar", value ? "expanded" : "collapsed");
      return !value;
    });
  }

  return (
    <aside
      className={cn(
        "sticky top-[4.5rem] hidden h-[calc(100dvh-4.5rem)] shrink-0 flex-col pb-5 pt-4 md:flex",
        collapsed ? "w-[76px]" : "w-[76px] lg:w-[232px]",
      )}
    >
      <nav aria-label={t("nav.primary")} className="flex flex-1 flex-col gap-0.5">
        {primaryNav.map((item) => (
          <NavRow key={item.to} item={item} collapsed={collapsed} unread={count} />
        ))}

        <div className="my-3 h-px bg-line" role="separator" />

        {secondaryNav.map((item) => (
          <NavRow key={item.to} item={item} collapsed={collapsed} unread={count} />
        ))}

        {profile?.is_admin && (
          <NavRow
            item={{ to: "/admin/reports", label: "nav.admin", icon: ShieldCheck }}
            collapsed={collapsed}
            unread={0}
          />
        )}
      </nav>

      <div className="mt-2 hidden flex-col gap-2 lg:flex">
        <button
          type="button"
          onClick={toggle}
          className={cn(
            "flex h-9 items-center gap-2 rounded-lg px-3 text-[0.6875rem] font-bold text-subtle transition hover:bg-brand-950/5 hover:text-brand-950",
            collapsed && "justify-center px-0",
          )}
          aria-label={t("a11y.toggleSidebar")}
          title={t("a11y.toggleSidebar")}
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          {!collapsed && <span>{t("a11y.toggleSidebar")}</span>}
        </button>
        {!collapsed && (
          <p className="px-3 text-[0.625rem] leading-relaxed text-subtle">
            © 2026 WADAAG
            <br />
            {t("app.tagline")}
          </p>
        )}
      </div>
    </aside>
  );
}
