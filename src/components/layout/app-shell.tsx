"use client";

import type { LucideIcon } from "lucide-react";
import {
  Archive,
  BadgeCheck,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  FileEdit,
  FilePlus2,
  FileText,
  LayoutDashboard,
  LayoutTemplate,
  ListTodo,
  LogOut,
  Menu,
  Search,
  Settings,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";

import { signOutAction } from "@/app/(auth)/login/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getDepartmentLabel, getRoleLabel } from "@/lib/enums";
import { cn } from "@/lib/utils";

type AppShellUser = {
  fullName: string;
  position: string;
  role: "ADMIN" | "SUPERVISOR" | "TECHNICIAN";
  department: "PSK1" | "PSK2" | "PSC" | "PTC" | "PPJ" | "PJS" | "KBC";
};

type AppShellProps = {
  children: ReactNode;
  user: AppShellUser;
};

type NavigationItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  roles?: AppShellUser["role"][];
  badge?: string;
};

type NavigationGroup = {
  label: string;
  icon: LucideIcon;
  items: NavigationItem[];
};

const navigationGroups: NavigationGroup[] = [
  {
    label: "ภาพรวมระบบ",
    icon: LayoutDashboard,
    items: [{ href: "/dashboard", label: "แดชบอร์ด", icon: LayoutDashboard }],
  },
  {
    label: "บริหารจัดการงาน",
    icon: ClipboardList,
    items: [
      {
        href: "/tasks/new",
        label: "ลงทะเบียนงานใหม่",
        icon: FilePlus2,
        roles: ["ADMIN"],
      },
      { href: "/tasks", label: "ติดตามงานค้าง", icon: ListTodo },
    ],
  },
  {
    label: "อนุมัติและตรวจสอบ",
    icon: CheckCircle2,
    items: [
      {
        href: "/approvals",
        label: "งานรออนุมัติ",
        icon: BadgeCheck,
        roles: ["SUPERVISOR"],
        badge: "0",
      },
    ],
  },
  {
    label: "ระบบเอกสาร",
    icon: FileText,
    items: [
      {
        href: "/documents/templates",
        label: "คลังเทมเพลต",
        icon: LayoutTemplate,
      },
      { href: "/documents", label: "จัดหน้าและสร้างเอกสาร", icon: FileEdit },
    ],
  },
  {
    label: "ทะเบียนประวัติ",
    icon: Archive,
    items: [
      {
        href: "/history/completed",
        label: "รายการงานเสร็จ",
        icon: CheckCheck,
      },
      {
        href: "/history/cancelled",
        label: "รายการงานยกเลิก",
        icon: XCircle,
      },
    ],
  },
  {
    label: "ตั้งค่า",
    icon: Settings,
    items: [{ href: "/settings", label: "โปรไฟล์", icon: Settings }],
  },
];

export function AppShell({ children, user }: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleGroups = useMemo(
    () =>
      navigationGroups
        .map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.roles || item.roles.includes(user.role),
          ),
        }))
        .filter((group) => group.items.length > 0),
    [user.role],
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <aside
        className={cn(
          "fixed inset-y-0 left-0 hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 lg:flex lg:flex-col",
          collapsed ? "w-20" : "w-72",
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          groups={visibleGroups}
          pathname={pathname}
          user={user}
        />
      </aside>

      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200",
          collapsed ? "lg:pl-20" : "lg:pl-72",
        )}
      >
        <Topbar
          collapsed={collapsed}
          groups={visibleGroups}
          mobileOpen={mobileOpen}
          onToggleCollapsed={() => setCollapsed((current) => !current)}
          onToggleMobile={setMobileOpen}
          pathname={pathname}
          user={user}
        />
        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>
    </div>
  );
}

function SidebarContent({
  collapsed,
  groups,
  onNavigate,
  pathname,
  user,
}: {
  collapsed: boolean;
  groups: NavigationGroup[];
  onNavigate?: () => void;
  pathname: string;
  user: AppShellUser;
}) {
  return (
    <>
      <div className="flex min-h-20 items-center gap-3 px-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white text-sm font-bold text-pea-900 shadow-sm">
          PEA
        </div>
        {!collapsed ? (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">ระบบงานเครื่องกล</p>
            <p className="truncate text-xs text-white/65">กบค. ฝบร.</p>
          </div>
        ) : null}
      </div>

      <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div className="flex flex-col gap-1" key={group.label}>
            {!collapsed ? (
              <p className="px-3 text-xs font-medium text-white/45">
                {group.label}
              </p>
            ) : null}
            {group.items.map((item) => (
              <SidebarLink
                collapsed={collapsed}
                item={item}
                key={item.href}
                onNavigate={onNavigate}
                pathname={pathname}
              />
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <UserSummary collapsed={collapsed} user={user} />
      </div>
    </>
  );
}

function SidebarLink({
  collapsed,
  item,
  onNavigate,
  pathname,
}: {
  collapsed: boolean;
  item: NavigationItem;
  onNavigate?: () => void;
  pathname: string;
}) {
  const isActive =
    pathname === item.href ||
    (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
  const Icon = item.icon;

  return (
    <Link
      className={cn(
        "group flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium text-white/72 transition duration-200 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        isActive && "bg-white text-pea-900 shadow-sm hover:bg-white",
        collapsed && "justify-center px-0",
      )}
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.75} />
      {!collapsed ? <span className="truncate">{item.label}</span> : null}
      {!collapsed && item.badge ? (
        <Badge className="ml-auto bg-red-500 text-white">{item.badge}</Badge>
      ) : null}
    </Link>
  );
}

function Topbar({
  collapsed,
  groups,
  mobileOpen,
  onToggleMobile,
  onToggleCollapsed,
  pathname,
  user,
}: {
  collapsed: boolean;
  groups: NavigationGroup[];
  mobileOpen: boolean;
  onToggleMobile: (open: boolean) => void;
  onToggleCollapsed: () => void;
  pathname: string;
  user: AppShellUser;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Sheet open={mobileOpen} onOpenChange={onToggleMobile}>
          <SheetTrigger
            aria-label="เปิดเมนู"
            className={cn(buttonVariants({ size: "icon", variant: "outline" }), "lg:hidden")}
          >
            <Menu data-icon="inline-start" strokeWidth={1.75} />
          </SheetTrigger>
          <SheetContent className="w-80 bg-sidebar p-0 text-sidebar-foreground" side="left">
            <SheetHeader className="sr-only">
              <SheetTitle>เมนูระบบ</SheetTitle>
            </SheetHeader>
            <SidebarContent
              collapsed={false}
              groups={groups}
              onNavigate={() => onToggleMobile(false)}
              pathname={pathname}
              user={user}
            />
          </SheetContent>
        </Sheet>

        <Button
          aria-label={collapsed ? "ขยายแถบเมนู" : "ยุบแถบเมนู"}
          className="hidden lg:inline-flex"
          onClick={onToggleCollapsed}
          size="icon"
          variant="outline"
        >
          <ChevronLeft
            className={cn("transition", collapsed && "rotate-180")}
            data-icon="inline-start"
            strokeWidth={1.75}
          />
        </Button>

        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="relative hidden w-full max-w-md md:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <Input
              className="h-10 rounded-xl bg-slate-50 pl-9"
              placeholder="ค้นหาเลขงาน ประเภทงาน หรือเอกสาร"
            />
          </div>
        </div>

        <div className="hidden min-w-0 items-center gap-3 sm:flex">
          <div className="min-w-0 text-right">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user.fullName}
            </p>
            <p className="truncate text-xs text-slate-500">
              {user.position} · {getDepartmentLabel(user.department)}
            </p>
          </div>
          <Avatar size="lg">
            <AvatarFallback className="bg-pea-500 text-white">
              {getInitials(user.fullName)}
            </AvatarFallback>
          </Avatar>
        </div>

        <form action={signOutAction}>
          <Button aria-label="ออกจากระบบ" size="icon" type="submit" variant="ghost">
            <LogOut data-icon="inline-start" strokeWidth={1.75} />
          </Button>
        </form>
      </div>
    </header>
  );
}

function UserSummary({
  collapsed,
  user,
}: {
  collapsed: boolean;
  user: AppShellUser;
}) {
  if (collapsed) {
    return (
      <Avatar className="mx-auto" size="lg">
        <AvatarFallback className="bg-white text-pea-900">
          {getInitials(user.fullName)}
        </AvatarFallback>
      </Avatar>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/10 p-3">
      <Avatar size="lg">
        <AvatarFallback className="bg-white text-pea-900">
          {getInitials(user.fullName)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{user.fullName}</p>
        <p className="truncate text-xs text-white/60">{getRoleLabel(user.role)}</p>
      </div>
    </div>
  );
}

function getInitials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}
