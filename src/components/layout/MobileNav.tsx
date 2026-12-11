import { NavLink } from "react-router-dom";
import { cn } from "@/lib/cn";
import { useAuth } from "@/features/auth/AuthProvider";
import { useI18n } from "@/i18n/I18nProvider";
import { useUnreadNotifications } from "@/hooks/useUnreadNotifications";
import { mobileNav } from "./navigation";

export function MobileNav() {
  const { user, profile } = useAuth();
  const { t } = useI18n();
  const { count } = useUnreadNotifications(user?.id ?? null);

  return (
    <nav
      aria-label={t("nav.primary")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur-md safe-bottom md:hidden"
    >
      <div className="mx-auto flex h-[3.75rem] max-w-lg items-stretch justify-around px-1">
        {mobileNav.map((item) => {
          const Icon = item.icon;
          const to = item.to === "/u/me" && profile ? `/u/${profile.username}` : item.to;
          return (
            <NavLink
              key={item.to}
              to={to}
              end={item.end}
              aria-label={t(item.label)}
              className={({ isActive }) =>
                cn(
                  "relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[0.625rem] font-bold transition-colors",
                  isActive ? "text-brand-800" : "text-subtle hover:text-brand-950",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      "relative flex h-8 w-12 items-center justify-center rounded-full transition-colors",
                      isActive && "bg-sage-soft",
                    )}
                  >
                    <Icon className="h-[1.2rem] w-[1.2rem]" strokeWidth={isActive ? 2.3 : 2} />
                    {item.badge === "notifications" && count > 0 && (
                      <span className="absolute right-2 top-0.5 flex min-h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.5rem] font-extrabold text-brand-950 ring-2 ring-paper">
                        {count > 9 ? "9+" : count}
                      </span>
                    )}
                  </span>
                  <span className="truncate">{t(item.label)}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
