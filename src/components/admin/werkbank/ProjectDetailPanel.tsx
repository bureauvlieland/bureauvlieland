import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEmailSuppressions } from "@/hooks/useEmailSuppressions";
import { SuppressedEmailNotice } from "@/components/admin/SuppressedEmailNotice";
import type { Tables } from "@/integrations/supabase/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Hotel, ExternalLink, ArrowDownLeft, ArrowUpRight, MessageSquare, Check, X, ListTodo, Share2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";
import { ProjectChatSheet } from "@/components/admin/ProjectChatSheet";
import {
  COMMUNICATION_STATE_META,
  type ProjectCommunicationState,
} from "@/lib/projectCommunication";
import type { ProjectSummary } from "@/lib/getProject";
import { MarkReadyForInvoiceButton } from "@/components/admin/MarkReadyForInvoiceButton";
import { SendTermsRequestButton } from "@/components/admin/SendTermsRequestButton";
import { PracticalInfoCard } from "@/components/admin/werkbank/PracticalInfoCard";
import { SnoozeProjectButton } from "@/components/admin/SnoozeProjectButton";
import { cn } from "@/lib/utils";
import { formatStayPeriod } from "@/lib/stayPeriod";
import { ItemDisplayStatusBadge } from "@/components/shared/ItemDisplayStatusBadge";
import { deriveItemDisplayStatusLoose } from "@/lib/itemStatus";
import { REFERRAL_STATUS_LABEL, type ReferralStatus } from "@/lib/weddingReferrals";
import { autoTodoLabel, todoPriorityLabel } from "@/lib/autoTodoCreator";
import { WeddingReferralDialog } from "@/components/admin/WeddingReferralDialog";
import type { ReferralKind } from "@/lib/weddingReferrals";

type ItemRow = Pick<
  Tables<"program_request_items">,
  | "id"
  | "block_name"
  | "block_type"
  | "day_index"
  | "preferred_time"
  | "confirmed_time"
  | "status"
  | "quoted_price"
  | "provider_id"
  | "provider_name"
  | "skip_partner_notification"
  | "customer_approved_at"
  | "customer_accepted_at"
  | "item_quote_status"
>;

type QuoteRow = Pick<
  Tables<"accommodation_quotes">,
  | "id"
  | "status"
  | "partner_id"
  | "price_total"
  | "accommodation_name"
  | "room_configuration"
> & {
  partners: Pick<Tables<"partners">, "id" | "name"> | null;
};

type LodgingRow = Pick<
  Tables<"accommodation_requests">,
  | "id"
  | "reference_number"
  | "status"
  | "arrival_date"
  | "departure_date"
  | "number_of_guests"
> & {
  accommodation_quotes: QuoteRow[];
};

type CommRow = Pick<
  Tables<"project_communications">,
  "id" | "communication_type" | "direction" | "subject" | "content" | "communication_date"
>;

type InvoiceRow = Pick<
  Tables<"bureau_invoices">,
  "id" | "invoice_number" | "amount_incl_vat" | "invoice_type" | "invoice_date"
>;

interface DetailData {
  items: ItemRow[];
  lodging: LodgingRow | null;
  comms: CommRow[];
  invoices: InvoiceRow[];  /** De aanvraag zelf: de samenvattingsregel en wat het doorverwijsdialoog nodig heeft. */
  request: RequestRow | null;
}

type RequestRow = Pick<Tables<"program_requests">, "id" | "created_at" | "program_description" | "general_notes" | "selected_dates" | "status">;

function CommBadge({ state }: { state: ProjectCommunicationState }) {
  const meta = COMMUNICATION_STATE_META[state];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full bg-muted px-2 py-0.5 text-xs font-medium", meta.tone)}>
      <span aria-hidden>{meta.emoji}</span>
      {meta.label}
    </span>
  );
}

function fmtEur(n: number | null | undefined) {
  if (n == null) return "—";
  return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(n);
}

function fmtTime(item: Pick<ItemRow, "confirmed_time" | "preferred_time">) {
  return item.confirmed_time ?? item.preferred_time ?? "—";
}

function netInvoiced(invoices: InvoiceRow[]) {
  return invoices.reduce((sum, inv) => {
    const amt = inv.amount_incl_vat ?? 0;
    return sum + (inv.invoice_type === "credit" ? -amt : amt);
  }, 0);
}

interface TodoRow {
  id: string;
  title: string;
  description: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  due_date: string | null;
  auto_type: string | null;
}

const PRIORITY_TONE: Record<TodoRow["priority"], string> = {
  urgent: "border-red-200 bg-red-50 text-red-700",
  high:   "border-amber-200 bg-amber-50 text-amber-700",
  normal: "border-slate-200 bg-slate-50 text-slate-700",
  low:    "border-slate-200 bg-white text-slate-600",
};

function ProjectActionsCard({ requestId }: { requestId: string }) {
  const queryClient = useQueryClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: todos = [], isLoading } = useQuery<TodoRow[]>({
    queryKey: ["werkbank-detail-todos", requestId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_todos")
        .select("id, title, description, priority, due_date, auto_type")
        .eq("related_request_id", requestId)
        .not("status", "in", "(done,dismissed)")
        .or(`snoozed_until.is.null,snoozed_until.lte.${today}`)
        .order("priority", { ascending: false })
        .order("due_date", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return (data ?? []) as TodoRow[];
    },
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ["werkbank-detail-todos", requestId] });
    queryClient.invalidateQueries({ queryKey: ["werkbank-inbox"] });
    queryClient.invalidateQueries({ queryKey: ["werkbank-projects"] });
  };

  const setStatus = async (id: string, status: "done" | "dismissed") => {
    const patch: Record<string, unknown> = { status };
    if (status === "done") patch.completed_at = new Date().toISOString();
    const { error } = await supabase.from("admin_todos").update(patch as never).eq("id", id);
    if (error) {
      toast({ title: "Kon niet bijwerken", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: status === "done" ? "Opgepakt" : "Gemarkeerd als niet relevant" });
    refreshAll();
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <ListTodo className="h-4 w-4 text-amber-600" /> Acties voor dit project
          {todos.length > 0 && (
            <Badge variant="secondary" className="text-[10px]">{todos.length}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Laden…</div>
        ) : todos.length === 0 ? (
          <div className="text-sm text-muted-foreground">Geen openstaande acties. 🎉</div>
        ) : (
          todos.map((t) => (
            <div
              key={t.id}
              className={cn(
                "flex flex-wrap items-start justify-between gap-2 rounded-md border px-3 py-2 text-sm",
                PRIORITY_TONE[t.priority],
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="font-medium leading-snug">{t.title}</div>
                {t.description && (
                  <div className="mt-0.5 text-xs opacity-80 whitespace-pre-wrap">{t.description}</div>
                )}
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] opacity-70">
                  <span>Prioriteit: {todoPriorityLabel(t.priority)}</span>
                  {t.due_date && <span>· Deadline {t.due_date}</span>}
                  {t.auto_type && <span>· {autoTodoLabel(t.auto_type)}</span>}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1 bg-white"
                  onClick={() => setStatus(t.id, "done")}
                >
                  <Check className="h-3.5 w-3.5" /> Opgepakt
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1"
                  onClick={() => setStatus(t.id, "dismissed")}
                >
                  <X className="h-3.5 w-3.5" /> Niet relevant
                </Button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function ProjectDetailPanel({ project }: { project: ProjectSummary | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [chatOpen, setChatOpen] = useState(false);
  // "Doorverwijzen" vanaf de Werkbank (plan website 2027, fase 1): hetzelfde
  // dialoog als in het projectmenu, hier voller ingevuld. Geen automatische
  // keuze: Erwin leest de samenvattingsregel en beslist.
  const [referralOpen, setReferralOpen] = useState(false);
  // Staat het klantadres op de suppressielijst, dan komt geen enkele mail aan.
  const { data: suppressionMap = {} } = useEmailSuppressions([project?.customer.email]);
  const customerSuppressions = Object.values(suppressionMap);

  const { data: detail, isLoading, error } = useQuery<DetailData>({
    queryKey: ["werkbank-detail", project?.id],
    enabled: !!project?.id,
    queryFn: async () => {
      const id = project!.id;

      const itemsPromise = supabase
        .from("program_request_items")
        .select(
          "id, block_name, block_type, day_index, preferred_time, confirmed_time, status, quoted_price, provider_id, provider_name, skip_partner_notification, customer_approved_at, customer_accepted_at, item_quote_status",
        )
        .eq("request_id", id)
        .order("day_index", { ascending: true });

      const lodgingPromise = project!.hasLodging
        ? supabase
            .from("accommodation_requests")
            .select(
              "id, reference_number, status, arrival_date, departure_date, number_of_guests, accommodation_quotes(id, status, partner_id, price_total, accommodation_name, room_configuration, partners!accommodation_quotes_partner_id_fkey(id, name))",
            )
            .eq("linked_program_id", id)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null });

      const requestPromise = supabase
        .from("program_requests")
        .select("id, created_at, program_description, general_notes, selected_dates, status")
        .eq("id", id)
        .maybeSingle();

      const commsPromise = supabase
        .from("project_communications")
        .select("id, communication_type, direction, subject, content, communication_date")
        .eq("request_id", id)
        .order("communication_date", { ascending: false })
        .limit(15);

      const invoicesPromise = supabase
        .from("bureau_invoices")
        .select("id, invoice_number, amount_incl_vat, invoice_type, invoice_date")
        .eq("request_id", id)
        .order("invoice_date", { ascending: false });

      const [items, lodging, comms, invoices, request] = await Promise.all([
        itemsPromise,
        lodgingPromise,
        commsPromise,
        invoicesPromise,
        requestPromise,
      ]);

      if (items.error) throw items.error;
      if ("error" in lodging && lodging.error) throw lodging.error;
      if (comms.error) throw comms.error;
      if (invoices.error) throw invoices.error;
      if (request.error) throw request.error;

      return {
        items: (items.data ?? []) as ItemRow[],
        lodging: (lodging.data ?? null) as LodgingRow | null,
        comms: (comms.data ?? []) as CommRow[],
        invoices: (invoices.data ?? []) as InvoiceRow[],
        request: (request.data ?? null) as RequestRow | null,
      };
    },
  });

  if (!project) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
        Selecteer een project links om details te zien.
      </div>
    );
  }

  // Doorverwijzen kan zolang het dossier niet al doorverwezen of geannuleerd is.
  const canRefer = !project.weddingReferral && project.pipeline !== "geannuleerd" && detail?.request?.status !== "cancelled";
  // Soort "Bruiloft" in de samenvattingsregel opent het dialoog als bruiloft; de rest als evenement.
  const referralKind: ReferralKind = /bruiloft/i.test(detail?.request?.program_description ?? "") ? "wedding" : "event";

  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-mono text-xs text-muted-foreground">{project.reference}</div>
          <h2 className="truncate text-xl font-semibold">
            {project.customer.company || project.customer.name}
          </h2>
          <div className="mt-1 text-sm text-muted-foreground">
            {project.numberOfPeople} personen
            {project.dates.length > 0 && ` · ${project.dates.join(" → ")}`}
          </div>
          {detail?.request?.program_description && (
            <p className="mt-1 text-sm text-foreground/80">{detail.request.program_description}</p>
          )}
          <div className="mt-2 flex flex-wrap gap-2">
            {project.pipeline === "geannuleerd" && (
              <Badge variant="destructive">Gearchiveerd</Badge>
            )}
            <CommBadge state={project.comm} />
            <Badge variant="outline">{project.pipeline.replace(/_/g, " ")}</Badge>
            {project.kind !== "programma_only" && (
              <Badge variant="secondary" className="gap-1">
                <Hotel className="h-3 w-3" />
                {project.kind === "logies_only" ? "logies-only" : "+ logies"}
              </Badge>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SnoozeProjectButton
            requestId={project.id}
            snoozedUntil={project.snoozedUntil}
            snoozedReason={project.snoozedReason}
            variant="compact"
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => setChatOpen(true)}
          >
            <MessageSquare className="mr-1 h-3.5 w-3.5" /> Chat met klant
          </Button>
          {canRefer && (
            <Button size="sm" variant="outline" onClick={() => setReferralOpen(true)}>
              <Share2 className="mr-1 h-3.5 w-3.5" /> Doorverwijzen
            </Button>
          )}
          <Button
            size="sm"
            onClick={() =>
              navigate(
                project.kind === "logies_only" && detail?.lodging
                  ? `/admin/logies/${detail.lodging.id}`
                  : `/admin/projecten/${project.id}`,
              )
            }
          >
            Open dossier <ExternalLink className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {customerSuppressions.length > 0 && <SuppressedEmailNotice suppressions={customerSuppressions} />}

      {project.isSnoozed && project.snoozedUntil && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          💤 Gesnoozed tot{" "}
          <strong>
            {new Date(project.snoozedUntil).toLocaleDateString("nl-NL", {
              weekday: "long", day: "numeric", month: "long", year: "numeric",
            })}
          </strong>
          {project.snoozedReason ? ` — ${project.snoozedReason}` : ""}.
          Tot die datum krijgt u geen automatische taken of herinneringen voor dit project.
        </div>
      )}

      {canRefer && (
        <WeddingReferralDialog
          open={referralOpen}
          onOpenChange={setReferralOpen}
          requestId={project.id}
          kind={referralKind}
          prefill={{
            coupleNames: project.customer.name,
            coupleEmail: project.customer.email,
            couplePhone: project.customer.phone,
            requestedAt: (detail?.request?.created_at ?? project.updatedAt).slice(0, 10),
            estimatedGuests: project.numberOfPeople,
            expectedWeddingDate: project.dates[0] ?? null,
          }}
          onSent={() => {
            queryClient.invalidateQueries({ queryKey: ["werkbank-inbox"] });
            queryClient.invalidateQueries({ queryKey: ["werkbank-detail", project.id] });
            toast({
              title: "Doorverwijzing aangemaakt",
              description: "Het dossier staat nu op Doorverwezen. Gaat de aanvraag niet verder als project? Annuleer hem dan via het dossier.",
            });
          }}
        />
      )}

      <ProjectChatSheet
        open={chatOpen}
        onOpenChange={setChatOpen}
        requestId={project.id}
        customerName={project.customer.name}
        customerEmail={project.customer.email}
      />

      {error && (
        <div className="rounded border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          Kon details niet laden: {(error as Error).message}
        </div>
      )}

      <Tabs defaultValue="overzicht">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="overzicht">Overzicht</TabsTrigger>
          <TabsTrigger value="programma">Programma</TabsTrigger>
          <TabsTrigger value="logies">Logies</TabsTrigger>
          <TabsTrigger value="financieel">Financieel</TabsTrigger>
          <TabsTrigger value="communicatie">Communicatie</TabsTrigger>
        </TabsList>

        <TabsContent value="overzicht" className="space-y-3">
          {project.weddingReferral && (
            <div className="rounded-md border border-pink-200 bg-pink-50 p-3 text-sm dark:border-pink-900/60 dark:bg-pink-950/40">
              <div className="font-medium text-pink-900 dark:text-pink-200">
                ↗️ Doorverwezen naar {project.weddingReferral.partnerName}
                {" · "}
                {new Date(project.weddingReferral.referredAt).toLocaleDateString("nl-NL", {
                  day: "numeric", month: "long", year: "numeric",
                })}
                {project.weddingReferral.status !== "referred" && (
                  <> · {REFERRAL_STATUS_LABEL[project.weddingReferral.status as ReferralStatus] ?? project.weddingReferral.status}</>
                )}
              </div>
              <p className="mt-1 text-pink-800 dark:text-pink-300">
                De partner regelt deze aanvraag; dit dossier vraagt geen actie meer van het bureau en krijgt
                geen automatische taken of herinneringen. Binnenkomende berichten blijven zichtbaar.{" "}
                <button
                  type="button"
                  className="underline underline-offset-2"
                  onClick={() => navigate("/admin/bruiloften")}
                >
                  Naar Doorverwijzingen
                </button>
              </p>
            </div>
          )}
          {project.comm === "bij_bureau" && project.bureauActionHints?.length ? (
            <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm dark:border-blue-900/60 dark:bg-blue-950/40">
              <div className="font-medium text-blue-900 dark:text-blue-200">🟢 Aan zet — Bureau Vlieland</div>
              <ul className="mt-1 space-y-0.5 text-blue-800 dark:text-blue-300">
                {project.bureauActionHints.map((h, i) => (
                  <li key={i}>→ {h}</li>
                ))}
              </ul>
            </div>
          ) : null}
          {!project.termsAcceptedAt && project.hasProgram && project.pipeline !== "geannuleerd" && (
            <div className={cn(
              "rounded-md border p-3",
              project.programPipeline === "akkoord_ontvangen" || project.programPipeline === "facturatie"
                ? "border-amber-300 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/40"
                : "bg-card",
            )}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm">
                  <div className="font-medium">Voorwaarden nog niet ondertekend</div>
                  <p className="text-xs text-muted-foreground">
                    {project.programPipeline === "akkoord_ontvangen" || project.programPipeline === "facturatie"
                      ? "De klant heeft akkoord gegeven maar nog niet getekend. Stuur een verzoek met een directe link naar het tabblad Akkoord."
                      : "Stuur de klant een directe link om akkoord te geven en te tekenen, bijvoorbeeld na een telefonisch akkoord."}
                  </p>
                </div>
                <SendTermsRequestButton
                  requestId={project.id}
                  customerEmail={project.customer.email}
                  termsAcceptedAt={project.termsAcceptedAt}
                  onDone={() => queryClient.invalidateQueries({ queryKey: ["werkbank-projects"] })}
                />
              </div>
            </div>
          )}
          {(project.programPipeline === "akkoord_ontvangen"
            || project.programPipeline === "av_getekend") && (
            <div className="rounded-md border bg-card p-3">
              <MarkReadyForInvoiceButton
                programId={project.id}
                termsAccepted={!!project.termsAcceptedAt}
                onDone={() => queryClient.invalidateQueries({ queryKey: ["werkbank-projects"] })}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {project.termsAcceptedAt
                  ? "Project verschuift naar Facturatie."
                  : "Let op: de voorwaarden zijn nog niet ondertekend. Stuur liever eerst een ondertekenverzoek."}
              </p>
            </div>
          )}
          <ProjectActionsCard requestId={project.id} />
          <div className="grid gap-3 md:grid-cols-2">
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Programma</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-sm">
                {project.hasProgram ? (
                  <>
                    <div className="text-xs text-muted-foreground">Pipeline: {project.programPipeline}</div>
                    <CommBadge state={project.programComm} />
                  </>
                ) : (
                  <div className="text-muted-foreground">Geen programma-spoor.</div>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Logies</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-sm">
                {project.hasLodging && project.lodgingComm ? (
                  <>
                    <div className="text-xs text-muted-foreground">Pipeline: {project.lodgingPipeline}</div>
                    <CommBadge state={project.lodgingComm} />
                  </>
                ) : (
                  <div className="text-muted-foreground">Geen logies in dit project.</div>
                )}
              </CardContent>
            </Card>
          </div>
          <PracticalInfoCard requestId={project.id} />
        </TabsContent>

        <TabsContent value="programma">
          {isLoading ? (
            <div className="p-4 text-sm text-muted-foreground">Laden…</div>
          ) : !detail || detail.items.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground">Geen programma-items.</div>
          ) : (
            <div className="space-y-1.5">
              {detail.items.map((it) => (
                <div key={it.id} className="flex items-center justify-between rounded border bg-background px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{it.block_name}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                      <span>{it.day_index === -1 ? "Intern" : `Dag ${it.day_index}`}</span>
                      <span>·</span>
                      <span>{fmtTime(it)}</span>
                      <ItemDisplayStatusBadge
                        status={deriveItemDisplayStatusLoose(it, {
                          audience: "admin",
                          quoteStatus: project.quoteStatus,
                          programPeople: project.numberOfPeople,
                          numberOfDays: project.dates.length || 1,
                        })}
                        audience="admin"
                      />

                      {it.block_type === "bureau" && <span>· Bureau Vlieland regelt</span>}
                      {it.provider_name && it.block_type !== "bureau" && <span>· {it.provider_name}</span>}
                    </div>
                  </div>
                  <div className="ml-2 shrink-0 text-right text-xs">
                    <div>{fmtEur(it.quoted_price)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="logies">
          {isLoading ? (
            <div className="p-4 text-sm text-muted-foreground">Laden…</div>
          ) : !detail?.lodging ? (
            <div className="p-4 text-sm text-muted-foreground">Geen logies-aanvraag.</div>
          ) : (
            <div className="space-y-2">
              <div className="rounded border bg-background px-3 py-2 text-sm">
                <div className="font-mono text-xs text-muted-foreground">{detail.lodging.reference_number}</div>
                <div>
                  {detail.lodging.number_of_guests} gasten · {formatStayPeriod(detail.lodging)}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">Status: {detail.lodging.status}</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-medium uppercase text-muted-foreground">Offertes</div>
                {detail.lodging.accommodation_quotes.length === 0 ? (
                  <div className="text-xs text-muted-foreground">Nog geen offertes.</div>
                ) : (
                  detail.lodging.accommodation_quotes.map((q) => (
                    <div key={q.id} className="flex items-center justify-between rounded border bg-background px-3 py-1.5 text-sm">
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {q.partners?.name ?? q.accommodation_name ?? "Onbekende partner"}
                        </div>
                        <div className="text-xs text-muted-foreground">{q.status}</div>
                      </div>
                      <div className="ml-2 shrink-0 text-xs">{fmtEur(q.price_total)}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="financieel">
          {isLoading ? (
            <div className="p-4 text-sm text-muted-foreground">Laden…</div>
          ) : !detail || detail.invoices.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground">Nog geen facturen.</div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between rounded bg-muted px-3 py-2 text-sm">
                <span className="text-muted-foreground">Netto gefactureerd (incl. btw)</span>
                <span className="font-medium">{fmtEur(netInvoiced(detail.invoices))}</span>
              </div>
              {detail.invoices.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded border bg-background px-3 py-2 text-sm">
                  <div>
                    <div className="font-medium">{inv.invoice_number}</div>
                    <div className="text-xs text-muted-foreground">
                      {inv.invoice_date} · {inv.invoice_type}
                    </div>
                  </div>
                  <div className={cn(inv.invoice_type === "credit" && "text-destructive")}>
                    {inv.invoice_type === "credit" ? "−" : ""}
                    {fmtEur(inv.amount_incl_vat)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="communicatie">
          {isLoading ? (
            <div className="p-4 text-sm text-muted-foreground">Laden…</div>
          ) : !detail || detail.comms.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground">Nog geen communicatie gelogd.</div>
          ) : (
            <div className="space-y-2">
              {detail.comms.map((c) => {
                const isInbound = c.direction === "inbound" || c.direction === "in";
                const Icon = isInbound ? ArrowDownLeft : ArrowUpRight;
                return (
                  <div key={c.id} className="rounded border bg-background px-3 py-2 text-sm">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Icon className="h-3 w-3" />
                        {c.communication_type} · {c.direction}
                      </span>
                      <span>{new Date(c.communication_date).toLocaleString("nl-NL")}</span>
                    </div>
                    {c.subject && <div className="mt-1 font-medium">{c.subject}</div>}
                    <div className="mt-0.5 line-clamp-3 whitespace-pre-wrap text-xs text-muted-foreground">
                      {c.content}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
