import {
  Bookmark,
  Compass,
  Home,
  Settings,
  UserRound,
  Users,
  Bell,
  type LucideIcon,
} from "lucide-react";
import type { TranslationKey } from "@/i18n/translations";

export interface NavItem {
  to: string;
  label: TranslationKey;
  icon: LucideIcon;
  end?: boolean;
  badge?: "notifications";
  protected?: boolean;
}

export const primaryNav: NavItem[] = [
  { to: "/", label: "nav.home", icon: Home, end: true },
  { to: "/explore", label: "nav.explore", icon: Compass },
  { to: "/communities", label: "nav.communities", icon: Users },
  { to: "/notifications", label: "nav.notifications", icon: Bell, badge: "notifications" },
  { to: "/u/me", label: "nav.profile", icon: UserRound },
];

export const secondaryNav: NavItem[] = [
  { to: "/saved", label: "nav.saved", icon: Bookmark },
  { to: "/settings", label: "nav.settings", icon: Settings },
];

export const mobileNav: NavItem[] = [
  { to: "/", label: "nav.home", icon: Home, end: true },
  { to: "/explore", label: "nav.explore", icon: Compass },
  { to: "/communities", label: "nav.communities", icon: Users },
  { to: "/notifications", label: "nav.notifications", icon: Bell, badge: "notifications" },
  { to: "/u/me", label: "nav.profile", icon: UserRound },
];
