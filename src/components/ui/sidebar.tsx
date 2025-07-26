"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { ChevronRight, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

const sidebarVariants = cva(
  "group/sidebar flex h-full flex-col overflow-y-auto border-r bg-sidebar-background text-sidebar-foreground transition-all duration-300 ease-in-out",
  {
    variants: {
      variant: {
        default: "w-64",
        collapsed: "w-16",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface SidebarProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof sidebarVariants> {
  isCollapsed?: boolean;
  onCollapseChange?: (isCollapsed: boolean) => void;
}

const Sidebar = React.forwardRef<HTMLDivElement, SidebarProps>(
  ({ className, variant, isCollapsed, onCollapseChange, ...props }, ref) => {
    const isMobile = useIsMobile();

    const currentVariant = isCollapsed ? "collapsed" : "default";

    const handleToggleCollapse = () => {
      if (onCollapseChange) {
        onCollapseChange(!isCollapsed);
      }
    };

    if (isMobile) {
      return (
        <Sheet>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="fixed left-4 top-4 z-50 md:hidden"
            >
              <ChevronRight className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className={cn(sidebarVariants({ variant: "default" }), className)}
            {...props}
          >
            <SheetHeader>
              <SheetTitle>Navigation</SheetTitle>
              <SheetClose asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-4 top-4"
                >
                  <X className="h-6 w-6" />
                </Button>
              </SheetClose>
            </SheetHeader>
            <div className="flex-1 overflow-y-auto">
              {props.children}
            </div>
          </SheetContent>
        </Sheet>
      );
    }

    return (
      <aside
        ref={ref}
        className={cn(sidebarVariants({ variant: currentVariant }), className)}
        {...props}
      >
        <div className="flex h-16 items-center justify-between px-4">
          {!isCollapsed && (
            <h2 className="text-xl font-semibold text-sidebar-primary">
              Dashboard
            </h2>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleToggleCollapse}
            className="group/toggle ml-auto"
          >
            <ChevronRight
              className={cn(
                "h-6 w-6 transition-transform duration-300",
                isCollapsed ? "rotate-180" : "",
              )}
            />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto">{props.children}</div>
      </aside>
    );
  },
);
Sidebar.displayName = "Sidebar";

const SidebarButtonVariants = cva(
  "flex w-full items-center justify-start gap-3 rounded-md px-4 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
  {
    variants: {
      variant: {
        default: "text-sidebar-foreground",
        active: "bg-sidebar-primary text-sidebar-primary-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

interface SidebarButtonProps
  extends React.ComponentPropsWithoutRef<"button">,
    VariantProps<typeof SidebarButtonVariants> {
  asChild?: boolean;
}

const SidebarButton = React.forwardRef<
  HTMLButtonElement,
  SidebarButtonProps
>(({ className, variant, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  const { isCollapsed } = useSidebar();

  return (
    <Comp
      ref={ref}
      className={cn(
        SidebarButtonVariants({ variant }),
        isCollapsed && "justify-center",
        className,
      )}
      {...props}
    />
  );
});
SidebarButton.displayName = "SidebarButton";

type SidebarLinkProps = {
  to: string;
} & React.ComponentPropsWithoutRef<"a"> & // Изменено: SidebarButtonProps на React.ComponentPropsWithoutRef<"a">
VariantProps<typeof SidebarButtonVariants>; // Добавлено для сохранения variant props

const SidebarLink = React.forwardRef<HTMLAnchorElement, SidebarLinkProps>(
  ({ to, children, ...props }, ref) => {
    const { isCollapsed } = useSidebar();
    return (
      <a
        ref={ref}
        href={to}
        className={cn(
          SidebarButtonVariants({ variant: props.variant }),
          isCollapsed && "justify-center",
          props.className,
        )}
        {...props}
      >
        {children}
      </a>
    );
  },
);
SidebarLink.displayName = "SidebarLink";

type SidebarContextType = {
  isCollapsed: boolean;
};

const SidebarContext = React.createContext<SidebarContextType | undefined>(
  undefined,
);

function useSidebar() {
  const context = React.useContext(SidebarContext);
  if (context === undefined) {
    throw new Error("useSidebar must be used within a Sidebar component");
  }
  return context;
}

export { Sidebar, SidebarButton, SidebarLink, useSidebar };