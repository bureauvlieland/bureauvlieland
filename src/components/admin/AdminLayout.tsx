import { ReactNode, useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Helmet } from "react-helmet";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  LogOut,
  Mail,
  Menu,
  Shield,
  Euro,
  Blocks,
  FolderKanban,
  ImageIcon,
  Settings,
  LayoutTemplate,
  Receipt,
  Banknote,
  HandCoins,
  ChevronDown,
  MessageCircle,
  Hotel,
  CalendarDays,
  BarChart3,
  Inbox,
  MapPin,
  Ticket,
  Landmark, Star, BookMarked, Heart, ScrollText, BellRing, PartyPopper } from "lucide-react";
import logo from "@/assets/logo.png";
import { usePurchaseInvoiceInboxCount } from "@/hooks/usePurchaseInvoiceInbox";
import { useSalesInboxCount } from "@/hooks/useSalesInbox";
import { useInvoicingReadyCount } from "@/hooks/useInvoicingReadyCount";
import { useBankPendingCount } from "@/hooks/useBankStatements";
import { useWerkbankInboxCount } from "@/hooks/useWerkbankInboxCount";
import { useInboundEventCount } from "@/hooks/useInboundEventCount";
import { InboxBell } from "@/components/admin/InboxBell";
import { useOpenConversations } from "@/hooks/useOpenConversations";


interface AdminLayoutProps {
  children: ReactNode;
}

interface AdminInfo {
  id: string;
  email: string;
}

interface MenuSection {
  label: string;
  items: { title: string; url: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[];
  collapsible?: boolean;
}

const useOpenTodoCount = () => {
  return useQuery({
    queryKey: ["admin-todo-count"],
    queryFn: async () => {
      const today = new Date().toISOString().split("T")[0];
      const { count, error } = await supabase
        .from("admin_todos")
        .select("id", { count: "exact", head: true })
        .in("status", ["todo", "in_progress"])
        .or(`snoozed_until.is.null,snoozed_until.lte.${today}`);
      if (error) throw error;
      return count || 0;
    },
    refetchInterval: 60000,
  });
};

const useOpenTicketsCount = () => {
  return useQuery({
    queryKey: ["admin-open-tickets-count"],
    queryFn: async () => {
      const { TICKET_BLOCK_IDS, TICKET_EXCLUDED_REQUEST_STATUSES, isOpenTicketRow, getTicketDate } =
        await import("@/lib/ticketItems");
      // Server-side voorselectie; de definitieve telling loopt via isOpenTicketRow()
      // zodat ook de reisdatum meetelt (verlopen tickets zijn geen open actie meer).
      const { data, error } = await supabase
        .from("program_request_items")
        .select(
          "id, block_id, status, day_index, booking_reference, booking_document_path, customer_approved_at, program_requests!inner(status, selected_dates)"
        )
        .in("block_id", TICKET_BLOCK_IDS as unknown as string[])
        .is("booking_reference", null)
        .is("booking_document_path", null)
        .neq("status", "cancelled")
        .not("customer_approved_at", "is", null)
        .not("program_requests.status", "in", `(${TICKET_EXCLUDED_REQUEST_STATUSES.join(",")})`);
      if (error) throw error;
      type Row = {
        block_id: string | null;
        status: string | null;
        day_index: number;
        booking_reference: string | null;
        booking_document_path: string | null;
        customer_approved_at: string | null;
        program_requests: { status: string | null; selected_dates: string[] | null } | null;
      };
      return ((data ?? []) as unknown as Row[]).filter((r) =>
        isOpenTicketRow({
          ...r,
          request_status: r.program_requests?.status ?? null,
          ticketDate: getTicketDate(r, r.program_requests?.selected_dates ?? null),
        })
      ).length;
    },
    refetchInterval: 60000,
  });
};

const AdminSidebar = ({ admin, onLogout }: { admin: AdminInfo; onLogout: () => void }) => {
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";
  const { data: todoCount = 0 } = useOpenTodoCount();
  const { data: werkbankCount = 0 } = useWerkbankInboxCount();
  const { data: inboundEventCount = 0 } = useInboundEventCount();
  const { data: inboxCount = 0 } = usePurchaseInvoiceInboxCount();
  const { data: salesInboxCount = 0 } = useSalesInboxCount();
  const { data: invoicingCount = 0 } = useInvoicingReadyCount();
  const { data: openTicketsCount = 0 } = useOpenTicketsCount();
  const { data: bankPendingCount = 0 } = useBankPendingCount();
  const { data: openConversations } = useOpenConversations();
  const messagesBadge = openConversations.counts.total;


  const menuSections: MenuSection[] = [
    {
      label: "Operationeel",
      items: [
        { title: "Werkbank", url: "/admin/werkbank", icon: Inbox, badge: werkbankCount },
        { title: "Binnengekomen", url: "/admin/werkbank?sectie=binnengekomen", icon: BellRing, badge: inboundEventCount },
        { title: "Projecten", url: "/admin/projecten", icon: CalendarDays },
        { title: "Sales Inbox", url: "/admin/sales-inbox", icon: Mail, badge: salesInboxCount },
        { title: "Tickets", url: "/admin/tickets", icon: Ticket, badge: openTicketsCount },
        { title: "CRM", url: "/admin/crm", icon: Users },
        { title: "Doorverwijzingen", url: "/admin/bruiloften", icon: Heart },
      ],
    },
    {
      label: "Berichten",
      items: [
        { title: "Berichtencentrum", url: "/admin/berichten", icon: MessageCircle, badge: messagesBadge },
      ],
    },
    {
      label: "Content",
      items: [
        { title: "Bouwstenen", url: "/admin/bouwstenen", icon: Blocks },
        { title: "Locaties", url: "/admin/locaties", icon: MapPin },
        { title: "Partnerprofielen", url: "/admin/partnerprofielen", icon: Hotel },
        { title: "Beoordelingen", url: "/admin/beoordelingen", icon: Star },
        { title: "Referenties", url: "/admin/referenties", icon: BookMarked },
        { title: "Evenementen", url: "/admin/evenementen", icon: PartyPopper },
        { title: "Templates", url: "/admin/templates", icon: LayoutTemplate },
        { title: "Media", url: "/admin/media", icon: ImageIcon },
      ],
    },
    {
      label: "Financiën",
      items: [
        { title: "Financieel", url: "/admin/financieel", icon: BarChart3 },
        { title: "Attributie", url: "/admin/attributie", icon: BarChart3 },
        { title: "Facturatie", url: "/admin/facturatie", icon: Euro, badge: invoicingCount },
        { title: "Inkoopfacturen", url: "/admin/inkoopfacturen", icon: Receipt },
        { title: "Inkoop-inbox", url: "/admin/inkoopfacturen/inbox", icon: Inbox, badge: inboxCount },
        { title: "Betaalbatches", url: "/admin/betaalbatches", icon: Banknote },
        { title: "Bankafschriften", url: "/admin/bankafschriften", icon: Landmark, badge: bankPendingCount },
        { title: "Commissies", url: "/admin/commissies", icon: HandCoins },
      ],
    },
    {
      label: "Systeem",
      items: [
        { title: "Instellingen", url: "/admin/instellingen", icon: Settings },
        { title: "Partnerafspraken", url: "/admin/partnerafspraken", icon: ScrollText },
        { title: "Email Templates", url: "/admin/berichten/templates", icon: Mail },
        { title: "Email health", url: "/admin/email-health", icon: BarChart3 },
      ],
    },
  ];

  const isItemActive = (url: string) => location.pathname === url;
  const isSectionActive = (section: MenuSection) =>
    section.items.some((item) => isItemActive(item.url));

  const renderMenuItems = (items: MenuSection["items"]) => (
    <SidebarMenu>
      {items.map((item) => {
        const isActive = isItemActive(item.url);
        return (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton asChild>
              <Link
                to={item.url}
                className={`flex items-center gap-3 px-4 py-2 rounded-lg transition-colors ${
                  isActive
                    ? "bg-amber-500/20 text-amber-400"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!isCollapsed && (
                  <span className="flex-1 flex items-center justify-between">
                    <span>{item.title}</span>
                    {item.badge && item.badge > 0 ? (
                      <Badge className="bg-amber-500 text-white text-[10px] h-5 min-w-5 flex items-center justify-center px-1.5">
                        {item.badge > 99 ? "99+" : item.badge}
                      </Badge>
                    ) : null}
                  </span>
                )}
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );

  return (
    <Sidebar className={isCollapsed ? "w-14" : "w-64"} collapsible="icon">
      <SidebarContent className="flex flex-col h-full bg-slate-900 text-white">
        {/* Logo */}
        <div className="p-4 border-b border-slate-700">
          <Link to="/admin/werkbank" className="flex items-center gap-3">
            <img src={logo} alt="Bureau Vlieland" className="h-8 w-auto" />
            {!isCollapsed && (
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">Admin</span>
                <Shield className="h-4 w-4 text-amber-400" />
              </div>
            )}
          </Link>
        </div>

        {/* Admin info */}
        {!isCollapsed && (
          <div className="px-4 py-3 border-b border-slate-700">
            <div className="flex items-center gap-3">
              <Avatar className="h-8 w-8 bg-amber-500">
                <AvatarFallback className="bg-amber-500 text-white text-xs">
                  {admin.email.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-400 truncate">{admin.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex-1 overflow-y-auto py-2">
          {menuSections.map((section) => {
            if (section.collapsible && !isCollapsed) {
              return (
                <Collapsible
                  key={section.label}
                  defaultOpen={isSectionActive(section)}
                  className="px-2 py-1"
                >
                  <CollapsibleTrigger className="flex items-center justify-between w-full px-2 py-1.5 text-xs uppercase tracking-wider text-slate-400 hover:text-slate-200 transition-colors">
                    <span>{section.label}</span>
                    <ChevronDown className="h-3 w-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {renderMenuItems(section.items)}
                  </CollapsibleContent>
                </Collapsible>
              );
            }

            return (
              <SidebarGroup key={section.label} className="py-1">
                {!isCollapsed && (
                  <SidebarGroupLabel className="text-slate-400 text-xs uppercase tracking-wider px-4">
                    {section.label}
                  </SidebarGroupLabel>
                )}
                <SidebarGroupContent>
                  {renderMenuItems(section.items)}
                </SidebarGroupContent>
              </SidebarGroup>
            );
          })}
        </div>

        {/* Logout button */}
        <div className="p-4 border-t border-slate-700">
          <Button
            variant="ghost"
            onClick={onLogout}
            className={`w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800 ${
              isCollapsed ? "px-2" : ""
            }`}
          >
            <LogOut className="h-5 w-5" />
            {!isCollapsed && <span className="ml-3">Uitloggen</span>}
          </Button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
};

export const AdminLayout = ({ children }: AdminLayoutProps) => {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState<AdminInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          navigate("/partner/login");
          return;
        }

        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .eq("role", "admin")
          .maybeSingle();

        if (roleError || !roleData) {
          navigate("/partner/werkbank");
          return;
        }

        setAdmin({
          id: session.user.id,
          email: session.user.email || "Admin",
        });
        setIsAdmin(true);
      } catch (error) {
        console.error("Error checking admin access:", error);
        navigate("/partner/login");
      } finally {
        setIsLoading(false);
      }
    };

    checkAdminAccess();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        navigate("/partner/login");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  // Realtime chat notification for admin
  const location = useLocation();
  useEffect(() => {
    if (!isAdmin) return;

    const channel = supabase
      .channel("admin-chat-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          const msg = payload.new as { sender_type: string; sender_name: string; content: string };
          if (msg.sender_type === "visitor" && !location.pathname.startsWith("/admin/berichten")) {
            const preview = msg.content.length > 80 ? msg.content.slice(0, 80) + "…" : msg.content;
            toast(`💬 ${msg.sender_name}`, {
              description: preview,
              action: {
                label: "Bekijken",
                onClick: () => navigate("/admin/berichten"),
              },
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, location.pathname, navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/partner/login");
  };

  const pageTitle = useMemo(() => getAdminPageTitle(location.pathname), [location.pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 flex">
        <div className="w-64 bg-slate-900">
          <Skeleton className="h-full w-full" />
        </div>
        <div className="flex-1 p-8">
          <Skeleton className="h-32 w-full mb-6" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!isAdmin || !admin) {
    return null;
  }


  return (
    <SidebarProvider>
      <Helmet>
        <title>{pageTitle} | Admin | Bureau Vlieland</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="min-h-screen flex w-full bg-slate-100">
        <AdminSidebar admin={admin} onLogout={handleLogout} />
        
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 border-b bg-white flex items-center px-4 gap-4">
            <SidebarTrigger>
              <Menu className="h-5 w-5" />
            </SidebarTrigger>
            <span className="font-semibold text-slate-900">Admin</span>
            <div className="ml-auto flex items-center gap-2">
              <InboxBell />
            </div>
          </header>

          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

const ADMIN_TITLE_MAP: Array<{ match: RegExp; title: string }> = [
  { match: /^\/admin\/werkbank/, title: "Werkbank" },
  { match: /^\/admin\/tickets/, title: "Tickets" },
  { match: /^\/admin\/attributie/, title: "Attributie & Concepten" },
  { match: /^\/admin\/projecten\/[^/]+\/offerte-preview/, title: "Offerte preview" },
  { match: /^\/admin\/(aanvragen|projecten)\/[^/]+\/factuur/, title: "Factuur maken" },
  { match: /^\/admin\/(aanvragen|projecten)\/[^/]+/, title: "Projectdetail" },
  { match: /^\/admin\/projecten/, title: "Projecten & Planning" },
  { match: /^\/admin\/programma-nieuw/, title: "Nieuw programma" },
  { match: /^\/admin\/crm/, title: "CRM" },
  { match: /^\/admin\/bruiloften/, title: "Doorverwijzingen" },
  { match: /^\/admin\/partnerafspraken/, title: "Partnerafspraken" },
  { match: /^\/admin\/partners\/[^/]+/, title: "Partnerdetail" },
  { match: /^\/admin\/chat/, title: "Chat" },
  { match: /^\/admin\/bouwstenen/, title: "Bouwstenen" },
  { match: /^\/admin\/locaties/, title: "Locaties" },
  { match: /^\/admin\/evenementen\/[^/]+/, title: "Evenement" },
  { match: /^\/admin\/evenementen/, title: "Evenementen" },
  { match: /^\/admin\/templates/, title: "Templates" },
  { match: /^\/admin\/media/, title: "Media" },
  { match: /^\/admin\/financieel/, title: "Financieel" },
  { match: /^\/admin\/facturatie/, title: "Facturatie" },
  { match: /^\/admin\/inkoopfacturen\/inbox/, title: "Inkoop-inbox" },
  { match: /^\/admin\/inkoopfacturen/, title: "Inkoopfacturen" },
  { match: /^\/admin\/commissies\/factuur-maken/, title: "Commissiefactuur maken" },
  { match: /^\/admin\/commissies\/facturen/, title: "Commissiefacturen" },
  { match: /^\/admin\/commissies/, title: "Commissies" },
  { match: /^\/admin\/instellingen/, title: "Instellingen" },
  { match: /^\/admin\/berichten\/templates/, title: "Email templates" },
  { match: /^\/admin\/berichten/, title: "Berichtencentrum" },
  { match: /^\/admin\/logs/, title: "Activiteitenlog" },
  { match: /^\/admin\/bankafschriften/, title: "Bankafschriften" },
  { match: /^\/admin\/(partner|logies)profielen/, title: "Partnerprofielen" },
  { match: /^\/admin\/logies\/[^/]+/, title: "Logiesdetail" },
  { match: /^\/admin\/dashboard/, title: "Dashboard" },
  { match: /^\/admin\/todos/, title: "Taken" },
];

function getAdminPageTitle(pathname: string): string {
  for (const entry of ADMIN_TITLE_MAP) {
    if (entry.match.test(pathname)) return entry.title;
  }
  return "Admin";
}

