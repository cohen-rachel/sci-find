import { Outlet, NavLink } from "react-router-dom";
import {
  FlaskConicalIcon,
  BarChart3Icon,
  UserCircle2Icon,
  ArrowLeftRightIcon,
  Settings2Icon,
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  {
    to: "/collect",
    label: "Data Collection",
    description: "Search and ingest new scientists",
    icon: FlaskConicalIcon,
  },
  {
    to: "/overview",
    label: "Group Overview",
    description: "See cohort-level metrics",
    icon: BarChart3Icon,
  },
  {
    to: "/profiles",
    label: "Profiles",
    description: "Dive into individual stats",
    icon: UserCircle2Icon,
  },
  {
    to: "/comparison",
    label: "Comparison",
    description: "Benchmark side-by-side",
    icon: ArrowLeftRightIcon,
  },
  {
    to: "/settings",
    label: "Settings",
    description: "Export or reset data",
    icon: Settings2Icon,
  },
];

export const Layout = () => {
  return (
    <div className="flex min-h-screen bg-muted/20">
      <aside className="hidden w-72 border-r bg-background/90 px-5 py-8 md:block">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wide text-primary">Sci-find</div>
          <p className="text-sm text-muted-foreground">
            Compare academic productivity with a modern research dashboard.
          </p>
        </div>
        <ScrollArea className="mt-6 h-[calc(100vh-10rem)] pr-2">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    cn(
                      "flex items-start gap-3 rounded-lg border border-transparent px-3 py-3 transition-colors hover:border-border hover:bg-muted/40",
                      isActive && "border-primary/50 bg-primary/5 text-primary",
                    )
                  }
                >
                  <Icon className="mt-0.5 h-5 w-5 flex-shrink-0" />
                  <div>
                    <div className="font-semibold">{item.label}</div>
                    <p className="text-sm text-muted-foreground">{item.description}</p>
                  </div>
                </NavLink>
              );
            })}
          </nav>
        </ScrollArea>
        <div className="mt-6 rounded-lg border bg-card p-3 text-xs text-muted-foreground">
          API base: <code>/api</code>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center gap-2 border-b bg-background/80 px-5 py-3 shadow-sm md:hidden">
          <div className="text-sm font-semibold">Sci-find</div>
          <span className="text-xs text-muted-foreground">Research productivity explorer</span>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

