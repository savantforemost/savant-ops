import {
  BriefcaseBusiness,
  CreditCard,
  FileText,
  Flag,
  House,
  LayoutGrid,
  LifeBuoy,
  ScrollText,
  Settings,
  ShieldCheck,
  Terminal,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label?: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  { items: [{ label: "Overview", href: "/overview", icon: House }] },
  {
    label: "Marketplace",
    items: [
      { label: "Users", href: "/users", icon: Users },
      { label: "Professionals", href: "/professionals", icon: BriefcaseBusiness },
      { label: "Identity checks", href: "/identity-checks", icon: ShieldCheck },
      { label: "Jobs", href: "/jobs", icon: FileText },
      { label: "Service catalogue", href: "/service-catalogue", icon: LayoutGrid },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Payments", href: "/payments", icon: CreditCard },
      { label: "Disputes", href: "/disputes", icon: Flag },
      { label: "Support", href: "/support", icon: LifeBuoy },
    ],
  },
  {
    label: "System",
    items: [
      { label: "Audit log", href: "/audit-log", icon: ScrollText },
      { label: "Server logs", href: "/server-logs", icon: Terminal },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

const allItems = navigation.flatMap((g) => g.items);

export function findNavItem(pathname: string | null) {
  if (!pathname) return undefined;
  return allItems.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
