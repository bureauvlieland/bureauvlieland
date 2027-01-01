import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Package,
  Search,
  Mail,
  Check,
  Download,
  Clock,
  CheckCircle,
  ArrowRight,
  Euro,
  Trash2,
  Upload,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { usePurchaseInvoices } from "@/hooks/usePurchaseInvoices";
import { useAppSettings } from "@/hooks/useAppSettings";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import { toast } from "sonner";
import { ForwardToAccountingDialog } from "@/components/admin/ForwardToAccountingDialog";
import { InvoiceForwardHistoryPopover } from "@/components/admin/InvoiceForwardHistoryPopover";
import { AddPurchaseInvoiceDialog } from "@/components/admin/AddPurchaseInvoiceDialog";
import { DuplicateCandidatesBanner } from "@/components/admin/purchase-invoices/DuplicateCandidatesBanner";
import { InvoiceConsistencyPanel } from "@/components/admin/purchase-invoices/InvoiceConsistencyPanel";
import { UploadInvoicePdfDialog } from "@/components/admin/UploadInvoicePdfDialog";
import { MissingPdfReminderButton } from "@/components/admin/MissingPdfReminderButton";
import { Plus, Landmark, Split, UserRound, AlertTriangle } from "lucide-react";
import { partnersSharingKvkWithoutRelatiecode, snelstartSupplierWarnings } from "@/lib/snelstartSupplier";
import { isCustomerBilled } from "@/lib/invoiceBilledTo";
import { DistributeLinesDialog } from "@/components/admin/purchase-invoices/DistributeLinesDialog";
import { Pill } from "@/components/system";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { PurchaseInvoiceWithRelations, PurchaseInvoiceStatus } from "@/types/purchaseInvoice";
import { isForwardableInvoice, isAwaitingPdfMatch, daysAwaitingPdf } from "@/lib/purchaseInvoiceStatusFlow";
import { directDebitAmount, isAwaitingDirectDebit, withholdsCommission } from "@/lib/purchaseInvoiceDirectDebit";
import { reportError } from "@/lib/errorReporting";
import { resolveInvoiceCommission } from "@/lib/purchaseInvoiceCommission";

export default function AdminPurchaseInvoices() {
  const [selectedRequestId, setSelectedRequestId] = useState<string>("all");
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<PurchaseInvoiceStatus | "customer_billed" | "all">("all");
  // Diep-link vanuit de commissie-werklijst: ?search=<factuurnummer>
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get("search") ?? "");
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([]);
  const [forwardDialogInvoice, setForwardDialogInvoice] = useState<PurchaseInvoiceWithRelations | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PurchaseInvoiceWithRelations | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [uploadPdfTarget, setUploadPdfTarget] = useState<PurchaseInvoiceWithRelations | null>(null);
  const [distributeInvoice, setDistributeInvoice] = useState<PurchaseInvoiceWithRelations | null>(null);


  const { commissionDefaults } = useAppSettings();
  const { invoices, isLoading, stats, markAsPaid, markAsForwarded, updateInvoice, deleteInvoice, getDownloadUrl } = usePurchaseInvoices({
    requestId: selectedRequestId !== "all" ? selectedRequestId : undefined,
    partnerId: selectedPartnerId !== "all" ? selectedPartnerId : undefined,
    status: selectedStatus,
    search: searchQuery || undefined,
  });

  // Fetch all partners for filter dropdown
  const { data: partners } = useQuery({
    queryKey: ["partners-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partners")
        .select("id, name")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // Fetch all bureau_central projects for filter dropdown
  const { data: projects } = useQuery({
    queryKey: ["bureau-central-projects"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("program_requests")
        .select("id, reference_number, customer_name, customer_company")
        .eq("invoicing_mode", "bureau_central")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedInvoices(invoices?.map(i => i.id) || []);
    } else {
      setSelectedInvoices([]);
    }
  };

  const handleSelectInvoice = (id: string, checked: boolean) => {
    if (checked) {
      setSelectedInvoices(prev => [...prev, id]);
    } else {
      setSelectedInvoices(prev => prev.filter(i => i !== id));
    }
  };

  const handleDownloadPdf = async (filePath: string) => {
    const url = await getDownloadUrl(filePath);
    if (url) {
      window.open(url, "_blank");
    }
  };

  const handleMarkAsPaid = async (id: string) => {
    await markAsPaid.mutateAsync(id);
  };

  // Omzetten tussen "aan het bureau" en "aan de gast" kan zolang het bureau
  // nog niets met de factuur deed: niet doorgestuurd, niet betaald, niet in een batch.
  const canToggleBilledTo = (invoice: PurchaseInvoiceWithRelations) =>
    !invoice.payment_batch_id && invoice.status !== "forwarded" && invoice.status !== "paid";

  // SnelStart-leverancierscontrole: gedeeld KvK zonder vast leveranciersnummer,
  // of een partner-IBAN dat afwijkt van de leverancierskaart in SnelStart.
  const { data: supplierPartners } = useQuery({
    queryKey: ["partners-snelstart-supplier"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("partners")
        .select("id, name, kvk_number, iban, snelstart_relatiecode, snelstart_iban");
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 5 * 60 * 1000,
  });
  const sharedKvk = partnersSharingKvkWithoutRelatiecode(supplierPartners ?? []);
  const supplierWarningsFor = (invoice: PurchaseInvoiceWithRelations): string[] => {
    const p = invoice.partner;
    if (!p) return [];
    return snelstartSupplierWarnings(p, sharedKvk.get(p.id) ?? []);
  };

  const getStatusBadge = (invoice: PurchaseInvoiceWithRelations) => {
    // De gast betaalde rechtstreeks: er is niets door te sturen of te betalen.
    if (isCustomerBilled(invoice)) {
      return (
        <Badge
          variant="outline"
          className="bg-teal-50 text-teal-700 border-teal-200"
          title="De gast heeft deze factuur rechtstreeks aan de partner betaald. Alleen grondslag voor de commissie; niet doorsturen, niet betalen."
        >
          <UserRound className="h-3 w-3 mr-1" />
          Gast betaalde rechtstreeks
        </Badge>
      );
    }
    switch (invoice.status) {
      case "pending_email_match": {
        if (invoice.file_path) {
          return (
            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
              <Clock className="h-3 w-3 mr-1" />
              In afwachting
            </Badge>
          );
        }
        const waiting = daysAwaitingPdf(invoice) ?? 0;
        const overdue = waiting > 14;
        return (
          <Badge
            variant="outline"
            className={overdue
              ? "bg-red-50 text-red-700 border-red-200"
              : "bg-orange-50 text-orange-700 border-orange-200"}
            title="Partner heeft de factuur per e-mail gestuurd; PDF nog niet gekoppeld"
          >
            <Upload className="h-3 w-3 mr-1" />
            Wacht op PDF{waiting > 0 ? ` (${waiting}d)` : ""}
          </Badge>
        );
      }
      case "pending":
        return (
          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
            <Clock className="h-3 w-3 mr-1" />
            In afwachting
          </Badge>
        );
      case "forwarded":
        return (
          <div className="flex flex-col gap-1 items-start">
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              <ArrowRight className="h-3 w-3 mr-1" />
              Doorgestuurd {invoice.forwarded_to_accounting_at && format(new Date(invoice.forwarded_to_accounting_at), "EEE d MMM", { locale: nl })}
            </Badge>
            {invoice.payment_batch && (
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">
                In batch {invoice.payment_batch.batch_reference}
              </Badge>
            )}
            {isAwaitingDirectDebit(invoice) && (
              <Badge
                variant="outline"
                className="bg-teal-50 text-teal-700 border-teal-200 text-xs"
                title="Partner incasseert zelf; gaat niet in een betaalbatch. Wordt betaald zodra de incasso op het bankafschrift gematcht is."
              >
                <Landmark className="h-3 w-3 mr-1" />
                Incasso
                {withholdsCommission(invoice) &&
                  ` ${directDebitAmount(invoice).toLocaleString("nl-NL", { style: "currency", currency: "EUR" })} na commissie`}
              </Badge>
            )}
          </div>
        );
      case "paid":
        return (
          <div className="flex flex-col gap-1 items-start">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              <CheckCircle className="h-3 w-3 mr-1" />
              Betaald {invoice.paid_at && format(new Date(invoice.paid_at), "EEE d MMM", { locale: nl })}
            </Badge>
            {invoice.payment_batch && (
              <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-xs">
                Via batch {invoice.payment_batch.batch_reference}
              </Badge>
            )}
          </div>
        );

    }
  };

  if (isLoading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-6">
          <Skeleton className="h-10 w-64" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-96" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Package className="h-8 w-8" />
              Inkoopfacturen
            </h1>
            <p className="text-muted-foreground">
              Facturen van partners aan Bureau Vlieland, en facturen aan de gast die alleen voor de commissie tellen
            </p>
          </div>
          <div className="flex items-center gap-2">
            <MissingPdfReminderButton invoices={invoices ?? []} />
            <Button onClick={() => setAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Inkoopfactuur toevoegen
            </Button>
          </div>
        </div>


        <DuplicateCandidatesBanner />

        <InvoiceConsistencyPanel />


        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="border-amber-200 bg-amber-50/50">
            <CardHeader className="pb-2">
              <CardDescription>In afwachting</CardDescription>
              <CardTitle className="text-2xl text-amber-700">{stats.pending}</CardTitle>
            </CardHeader>
          </Card>
          <Card className={stats.awaitingPdf > 0 ? "border-orange-300 bg-orange-50/60" : "border-slate-200"}>
            <CardHeader className="pb-2">
              <CardDescription>Wacht op PDF</CardDescription>
              <CardTitle className={stats.awaitingPdf > 0 ? "text-2xl text-orange-700" : "text-2xl"}>{stats.awaitingPdf}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-blue-200 bg-blue-50/50">
            <CardHeader className="pb-2">
              <CardDescription>Doorgestuurd</CardDescription>
              <CardTitle className="text-2xl text-blue-700">{stats.forwarded}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-green-200 bg-green-50/50">
            <CardHeader className="pb-2">
              <CardDescription>Betaald</CardDescription>
              <CardTitle className="text-2xl text-green-700">{stats.paid}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="border-slate-200">
            <CardHeader className="pb-2">
              <CardDescription>Totaal incl. BTW</CardDescription>
              <CardTitle className="text-2xl flex items-center gap-1">
                <Euro className="h-5 w-5" />
                {stats.totalAmount.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Select value={selectedRequestId} onValueChange={setSelectedRequestId}>
                <SelectTrigger className="w-[250px]">
                  <SelectValue placeholder="Alle projecten" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle projecten</SelectItem>
                  {projects?.map(project => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.reference_number || "Geen ref"} - {project.customer_company || project.customer_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedPartnerId} onValueChange={setSelectedPartnerId}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Alle partners" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle partners</SelectItem>
                  {partners?.map(partner => (
                    <SelectItem key={partner.id} value={partner.id}>
                      {partner.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={selectedStatus} onValueChange={(v) => setSelectedStatus(v as PurchaseInvoiceStatus | "customer_billed" | "all")}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Alle statussen" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Alle statussen</SelectItem>
                  <SelectItem value="pending">In afwachting</SelectItem>
                  <SelectItem value="pending_email_match">Wacht op PDF</SelectItem>
                  <SelectItem value="forwarded">Doorgestuurd</SelectItem>
                  <SelectItem value="paid">Betaald</SelectItem>
                  <SelectItem value="customer_billed">Gast betaalde rechtstreeks{stats.customerBilled > 0 ? ` (${stats.customerBilled})` : ""}</SelectItem>
                </SelectContent>
              </Select>

              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Zoek factuurnummer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoices Table */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Facturen</CardTitle>
              <CardDescription>{invoices?.length || 0} facturen gevonden</CardDescription>
            </div>
            {selectedInvoices.length > 0 && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setBulkDeleteOpen(true)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Verwijderen ({selectedInvoices.length})
                </Button>
                <Button
                  onClick={async () => {
                    const selection = invoices?.filter(i => selectedInvoices.includes(i.id)) || [];
                    const blocked = selection.filter(i => isAwaitingPdfMatch(i));
                    if (blocked.length > 0) {
                      toast.error(`${blocked.length} factuur/facturen wachten nog op de PDF uit de inkoop-inbox — koppel die eerst`);
                    }
                    const targets = selection.filter(i => isForwardableInvoice(i));
                    if (targets.length === 0) {
                      toast.info("Geen verzendbare facturen geselecteerd");
                      return;
                    }
                    toast.info(`Bezig met versturen van ${targets.length} factuur/facturen…`);
                    let ok = 0;
                    let failed = 0;
                    for (const invoice of targets) {
                      try {
                        const { error: fnError } = await supabase.functions.invoke("forward-purchase-invoice", {
                          body: { invoiceId: invoice.id, includePdf: !!invoice.file_path, origin: window.location.origin },
                        });
                        if (fnError) throw fnError;
                        await markAsForwarded.mutateAsync(invoice.id);
                        ok++;
                      } catch (err) {
                        reportError(err, { where: "AdminPurchaseInvoices: Bulk forward mislukt", invoiceId: invoice.id });
                        failed++;
                      }
                    }
                    if (ok > 0) toast.success(`${ok} factuur/facturen verstuurd naar boekhouding`);
                    if (failed > 0) toast.error(`${failed} factuur/facturen mislukt — zie console`);
                    setSelectedInvoices([]);
                  }}
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Bulk doorsturen ({selectedInvoices.length})
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent>
            {!invoices || invoices.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Geen inkoopfacturen gevonden</p>
                <p className="text-sm">
                  Inkoopfacturen worden hier getoond zodra partners facturen registreren voor bureau_central projecten.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedInvoices.length === invoices.length && invoices.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>Factuurnummer</TableHead>
                    <TableHead>Partner</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Omschrijving</TableHead>
                    <TableHead className="text-right">Bedrag incl.</TableHead>
                    <TableHead className="text-right">Commissie</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Acties</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedInvoices.includes(invoice.id)}
                          onCheckedChange={(checked) => handleSelectInvoice(invoice.id, !!checked)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span>{invoice.invoice_number}</span>
                            {(invoice.description || "").startsWith("[via e-mail]") && (
                              <Badge
                                variant="outline"
                                className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] px-1.5 py-0 h-5"
                                title="Geregistreerd via e-mail — PDF wordt verwacht in inkoop-inbox"
                              >
                                <Mail className="h-2.5 w-2.5 mr-1" />
                                via e-mail
                              </Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(invoice.invoice_date), "EEE d MMM yyyy", { locale: nl })}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {invoice.partner?.name}
                        {(() => {
                          const warnings = supplierWarningsFor(invoice);
                          if (warnings.length === 0) return null;
                          return (
                            <div className="mt-1">
                              <Badge
                                variant="outline"
                                className="bg-amber-50 text-amber-700 border-amber-200 text-xs"
                                title={warnings.join("\n")}
                              >
                                <AlertTriangle className="h-3 w-3 mr-1" />
                                SnelStart-leverancier controleren
                              </Badge>
                            </div>
                          );
                        })()}
                      </TableCell>
                      <TableCell>
                        {invoice.request_id ? (
                          <>
                            <Link
                              to={`/admin/projecten/${invoice.request_id}`}
                              className="text-primary hover:underline"
                            >
                              {invoice.program_request?.reference_number || "Geen ref"}
                            </Link>
                            <div className="text-xs text-muted-foreground">
                              {invoice.program_request?.customer_company || invoice.program_request?.customer_name}
                            </div>
                          </>
                        ) : (
                          <div className="space-y-0.5">
                            <Pill tone="info">Verzamelfactuur</Pill>
                            <div className="text-xs text-muted-foreground">
                              {(invoice.line_projects ?? []).length > 0
                                ? (invoice.line_projects ?? []).map((p, idx) => (
                                    <span key={p.id}>
                                      {idx > 0 && ", "}
                                      <Link to={`/admin/projecten/${p.id}`} className="text-primary hover:underline">
                                        {p.reference_number || "Geen ref"}
                                      </Link>
                                    </span>
                                  ))
                                : "nog niet verdeeld"}
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {(invoice.description || "").replace(/^\[via e-mail\]\s*/, "") || invoice.program_request_item?.block_name || "-"}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        €{Number(invoice.amount_incl_vat ?? (Number(invoice.amount_excl_vat || 0) + Number(invoice.vat_amount || 0))).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right">
                        {(() => {
                          const resolved = resolveInvoiceCommission(invoice, { defaults: commissionDefaults });
                          if (!resolved) {
                            return <span className="text-xs text-muted-foreground">—</span>;
                          }
                          const { amount, status } = resolved;
                          if (status === "exempt") {
                            return (
                              <div className="flex flex-col items-end gap-0.5">
                                <span className="text-xs text-muted-foreground">—</span>
                                <Badge variant="secondary" className="text-[10px] px-1.5 py-0" title={invoice.commission_exempt_reason ?? undefined}>
                                  Commissievrij
                                </Badge>
                              </div>
                            );
                          }
                          const variant: "default" | "secondary" | "outline" =
                            status === "invoiced" || status === "paid" ? "default" : "outline";
                          return (
                            <div className="flex flex-col items-end gap-0.5">
                              <span className="font-mono text-sm">
                                €{amount.toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <Badge variant={variant} className="text-[10px] px-1.5 py-0">
                                {status === "paid" ? "Betaald" : status === "invoiced" ? "Gefactureerd" : "Openstaand"}
                              </Badge>
                            </div>
                          );
                        })()}
                      </TableCell>
                      <TableCell>{getStatusBadge(invoice)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDistributeInvoice(invoice)}
                            title="Regels verdelen over projecten (verzamelfactuur)"
                          >
                            <Split className="h-4 w-4" />
                          </Button>
                          {invoice.file_path ? (

                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDownloadPdf(invoice.file_path!)}
                              title="Download PDF"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setUploadPdfTarget(invoice)}
                              title="PDF toevoegen"
                              className="text-amber-700 hover:text-amber-800 hover:bg-amber-50"
                            >
                              <Upload className="h-4 w-4" />
                            </Button>
                          )}
                          {!isCustomerBilled(invoice) && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setForwardDialogInvoice(invoice)}
                                title={invoice.status === "pending" ? "Doorsturen naar Snelstart" : "Opnieuw doorsturen"}
                              >
                                <Mail className="h-4 w-4" />
                              </Button>
                              <InvoiceForwardHistoryPopover
                                invoiceId={invoice.id}
                                onResend={() => setForwardDialogInvoice(invoice)}
                              />
                              {invoice.status !== "paid" && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleMarkAsPaid(invoice.id)}
                                  title="Markeer als betaald"
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                              )}
                            </>
                          )}
                          {canToggleBilledTo(invoice) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                updateInvoice.mutate({ id: invoice.id, billed_to: isCustomerBilled(invoice) ? "bureau" : "customer" })
                              }
                              title={
                                isCustomerBilled(invoice)
                                  ? "Toch een factuur aan Bureau Vlieland: het bureau stuurt hem door en betaalt"
                                  : "De gast heeft deze factuur rechtstreeks betaald: alleen commissie, niet doorsturen of betalen"
                              }
                              className={isCustomerBilled(invoice) ? "text-teal-700 hover:text-teal-800 hover:bg-teal-50" : undefined}
                            >
                              <UserRound className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget(invoice)}
                            title="Inkoopfactuur verwijderen"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Forward to Accounting Dialog */}
      <ForwardToAccountingDialog
        invoice={forwardDialogInvoice}
        onClose={() => setForwardDialogInvoice(null)}
      />

      {/* Add Purchase Invoice Dialog */}
      <AddPurchaseInvoiceDialog
        open={addDialogOpen}
        onClose={() => setAddDialogOpen(false)}
      />

      {/* Upload PDF to existing invoice */}
      <UploadInvoicePdfDialog
        invoice={uploadPdfTarget}
        onClose={() => setUploadPdfTarget(null)}
      />

      <DistributeLinesDialog invoice={distributeInvoice} onClose={() => setDistributeInvoice(null)} />

      {/* Single delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Inkoopfactuur verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget && (
                <>
                  Je staat op het punt om factuur <strong>{deleteTarget.invoice_number || "(zonder nummer)"}</strong>{" "}
                  van <strong>{deleteTarget.partner?.name}</strong> (€
                  {Number(deleteTarget.amount_incl_vat ?? (Number(deleteTarget.amount_excl_vat || 0) + Number(deleteTarget.vat_amount || 0))).toLocaleString("nl-NL", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}) te verwijderen.
                  <br /><br />
                  Dit reset ook de factuur- en commissie-status op het bijbehorende programma-onderdeel,
                  en haalt de klantregels weg die deze factuur daar heeft gezet (de klant krijgt dan weer de offerteprijs).
                  Als deze factuur via de inbox is binnengekomen, komt het inbox-item automatisch terug op <strong>Nieuw</strong> zodat je opnieuw kunt verwerken.
                  Deze actie kan niet ongedaan worden gemaakt.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                if (!deleteTarget) return;
                await deleteInvoice.mutateAsync(deleteTarget);
                setDeleteTarget(null);
              }}
            >
              Verwijderen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk delete confirmation */}
      <AlertDialog open={bulkDeleteOpen} onOpenChange={setBulkDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{selectedInvoices.length} inkoopfacturen verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              Alle geselecteerde inkoopfacturen worden permanent verwijderd. De bijbehorende
              factuur- en commissie-status op de gekoppelde programma-onderdelen wordt teruggezet.
              Deze actie kan niet ongedaan worden gemaakt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async () => {
                const targets = invoices?.filter(i => selectedInvoices.includes(i.id)) || [];
                for (const inv of targets) {
                  await deleteInvoice.mutateAsync(inv);
                }
                setSelectedInvoices([]);
                setBulkDeleteOpen(false);
              }}
            >
              Verwijderen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
