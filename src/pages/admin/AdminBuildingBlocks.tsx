import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
  Plus,
  Search,
  Edit,
  Blocks,
  Filter,
  Copy,
  X,
  Loader2,
} from "lucide-react";
import {
  useAdminBuildingBlocks,
  useDuplicateBuildingBlock,
  useBulkUpdateBuildingBlocks,
  type BuildingBlockBulkUpdates,
} from "@/hooks/useBuildingBlocks";
import { BuildingBlockSheet } from "@/components/admin/BuildingBlockSheet";
import { categoryLabels, blockTypeLabels, statusLabels } from "@/types/buildingBlock";
import { getBlockImage } from "@/lib/buildingBlockUtils";
import { useToast } from "@/hooks/use-toast";
import type { BuildingBlock, BuildingBlockCategory, BuildingBlockType, BuildingBlockStatus } from "@/types/buildingBlock";

const statusBadgeStyles: Record<BuildingBlockStatus, string> = {
  concept: "bg-muted text-muted-foreground",
  active: "bg-blue-100 text-blue-700 border-blue-200",
  published: "bg-green-100 text-green-700 border-green-200",
};

/**
 * Een bulkactie: welk veld verandert, naar welke waarde en hoe we dat tonen.
 * De waarde is altijd een string (uit een Select); "none" bij partner = geen partner.
 */
type BulkField = "status" | "category" | "block_type" | "provider_id";
type PendingBulkAction = { field: BulkField; value: string; label: string };

const bulkFieldLabels: Record<BulkField, string> = {
  status: "Status",
  category: "Categorie",
  block_type: "Type",
  provider_id: "Partner",
};

/** Zet een bulkactie om in de kolommen die naar de database gaan (zelfde regels als de bewerk-sheet). */
const bulkActionToUpdates = (action: PendingBulkAction): BuildingBlockBulkUpdates => {
  switch (action.field) {
    case "status": {
      const status = action.value as BuildingBlockStatus;
      return {
        status,
        is_published: status === "published",
        is_active: status !== "concept",
      };
    }
    case "category":
      return { category: action.value as BuildingBlockCategory };
    case "block_type":
      return { block_type: action.value as BuildingBlockType };
    case "provider_id":
      return { provider_id: action.value === "none" ? null : action.value };
  }
};

const AdminBuildingBlocks = () => {
  const { data: blocks, isLoading } = useAdminBuildingBlocks();
  const duplicateBlock = useDuplicateBuildingBlock();
  const bulkUpdate = useBulkUpdateBuildingBlocks();
  const { toast } = useToast();
  
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<BuildingBlockCategory | "all">("all");
  const [typeFilter, setTypeFilter] = useState<BuildingBlockType | "all">("all");
  const [statusFilter, setStatusFilter] = useState<BuildingBlockStatus | "all">("all");
  const [partnerFilter, setPartnerFilter] = useState<string>("all");
  
  const [sheetOpen, setSheetOpen] = useState(false);
  const [selectedBlock, setSelectedBlock] = useState<BuildingBlock | null>(null);

  // Bulk-selectie: ids van aangevinkte bouwstenen + de actie die op bevestiging wacht
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pendingBulkAction, setPendingBulkAction] = useState<PendingBulkAction | null>(null);

  // Bouwstenen die (na een update) niet meer in de lijst staan vallen uit de selectie
  useEffect(() => {
    if (!blocks) return;
    const known = new Set(blocks.map((b) => b.id));
    setSelectedIds((prev) => {
      const next = new Set(Array.from(prev).filter((id) => known.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [blocks]);

  // ?edit=<id> opent een bouwsteen direct (link vanuit Partnerdetail → MAP-overzicht).
  const [searchParams, setSearchParams] = useSearchParams();
  const editId = searchParams.get("edit");
  useEffect(() => {
    if (!editId || !blocks) return;
    const block = blocks.find((b) => b.id === editId);
    if (block) {
      setSelectedBlock(block);
      setSheetOpen(true);
    }
    setSearchParams({}, { replace: true });
  }, [editId, blocks, setSearchParams]);
  
  // Unique partners present in the building blocks
  const partnerOptions = Array.from(
    new Map(
      (blocks ?? [])
        .filter((b) => b.provider_id && b.provider?.name)
        .map((b) => [b.provider_id as string, b.provider!.name as string]),
    ).entries(),
  ).sort((a, b) => a[1].localeCompare(b[1], "nl"));
  
  // Filter blocks
  const filteredBlocks = blocks?.filter((block) => {
    const matchesSearch = block.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      block.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === "all" || block.category === categoryFilter;
    const matchesType = typeFilter === "all" || block.block_type === typeFilter;
    const matchesStatus = statusFilter === "all" || block.status === statusFilter;
    const matchesPartner =
      partnerFilter === "all" ||
      (partnerFilter === "none" ? !block.provider_id : block.provider_id === partnerFilter);
    
    return matchesSearch && matchesCategory && matchesType && matchesStatus && matchesPartner;
  }) || [];

  const filteredIds = filteredBlocks.map((b) => b.id);
  const selectedInViewCount = filteredIds.filter((id) => selectedIds.has(id)).length;
  const allInViewSelected = filteredIds.length > 0 && selectedInViewCount === filteredIds.length;
  const someInViewSelected = selectedInViewCount > 0 && !allInViewSelected;

  const toggleSelectAllInView = (checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) filteredIds.forEach((id) => next.add(id));
      else filteredIds.forEach((id) => next.delete(id));
      return next;
    });
  };

  const toggleSelect = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const askBulkAction = (field: BulkField, value: string, label: string) => {
    if (selectedIds.size === 0) return;
    setPendingBulkAction({ field, value, label });
  };

  const runBulkAction = async () => {
    if (!pendingBulkAction) return;
    const ids = Array.from(selectedIds);
    const action = pendingBulkAction;
    try {
      await bulkUpdate.mutateAsync({ ids, updates: bulkActionToUpdates(action) });
      toast({
        title: "Bouwstenen bijgewerkt",
        description: `${ids.length} bouwsteen${ids.length === 1 ? "" : "en"}: ${bulkFieldLabels[action.field].toLowerCase()} → ${action.label}.`,
      });
      setPendingBulkAction(null);
      clearSelection();
    } catch (error) {
      toast({
        title: "Fout",
        description: error instanceof Error ? error.message : "Er ging iets mis bij het bijwerken.",
        variant: "destructive",
      });
    }
  };

  
  const handleEdit = (block: BuildingBlock) => {
    setSelectedBlock(block);
    setSheetOpen(true);
  };
  
  const handleCreate = () => {
    setSelectedBlock(null);
    setSheetOpen(true);
  };
  
  const handleDuplicate = async (block: BuildingBlock) => {
    try {
      await duplicateBlock.mutateAsync(block);
      toast({
        title: "Bouwsteen gedupliceerd",
        description: `${block.name} is gekopieerd als concept.`,
      });
    } catch (error: any) {
      toast({
        title: "Fout",
        description: error.message || "Er ging iets mis bij het dupliceren.",
        variant: "destructive",
      });
    }
  };
  
  const formatPrice = (block: BuildingBlock) => {
    if (block.price_display_override) return block.price_display_override;
    if (!block.price_adult) return "—";
    
    const prefix = block.is_from_price ? "vanaf " : "";
    const price = `€ ${block.price_adult.toFixed(2).replace(".", ",")}`;
    const note = block.price_adult_note ? ` ${block.price_adult_note}` : "";
    
    return `${prefix}${price}${note}`;
  };
  
  const statusCounts = {
    concept: blocks?.filter(b => b.status === "concept").length || 0,
    active: blocks?.filter(b => b.status === "active").length || 0,
    published: blocks?.filter(b => b.status === "published").length || 0,
  };
  
  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Blocks className="h-6 w-6" />
              Bouwstenen
            </h1>
            <p className="text-slate-500 mt-1">
              Beheer de bouwstenen voor de programma configurator
            </p>
          </div>
          <Button onClick={handleCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Nieuwe bouwsteen
          </Button>
        </div>
        
        {/* Filters */}
        <div className="bg-white rounded-lg border p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Zoeken..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            
            <Select value={categoryFilter} onValueChange={(v) => setCategoryFilter(v as BuildingBlockCategory | "all")}>
              <SelectTrigger className="w-[150px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Categorie" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle categorieën</SelectItem>
                <SelectItem value="outdoor">Outdoor & Sport</SelectItem>
                <SelectItem value="excursies">Excursies</SelectItem>
                <SelectItem value="entertainment">Entertainment</SelectItem>
                <SelectItem value="locaties">Locaties</SelectItem>
                <SelectItem value="catering">Catering</SelectItem>
                <SelectItem value="vervoer">Vervoer</SelectItem>
                <SelectItem value="services">Services</SelectItem>
                <SelectItem value="overig">Overig</SelectItem>
                <SelectItem value="activiteiten">Activiteiten</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={typeFilter} onValueChange={(v) => setTypeFilter(v as BuildingBlockType | "all")}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle types</SelectItem>
                <SelectItem value="bureau">Bureau</SelectItem>
                <SelectItem value="partner">Partner</SelectItem>
                <SelectItem value="self_arranged">Zelf regelen</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as BuildingBlockStatus | "all")}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle statussen</SelectItem>
                <SelectItem value="concept">Concept</SelectItem>
                <SelectItem value="active">Actief</SelectItem>
                <SelectItem value="published">Gepubliceerd</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={partnerFilter} onValueChange={setPartnerFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Partner" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alle partners</SelectItem>
                <SelectItem value="none">Zonder partner</SelectItem>
                {partnerOptions.map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Bulkacties voor de geselecteerde bouwstenen */}
        {selectedIds.size > 0 && (
          <div
            className="bg-slate-900 text-white rounded-lg px-4 py-3 flex flex-wrap items-center gap-3"
            data-testid="bulk-action-bar"
          >
            <span className="font-medium">
              {selectedIds.size} geselecteerd
              {selectedInViewCount !== selectedIds.size && (
                <span className="text-slate-300 font-normal"> ({selectedInViewCount} in huidige filter)</span>
              )}
            </span>

            <Select value="" onValueChange={(v) => askBulkAction("status", v, statusLabels[v as BuildingBlockStatus])}>
              <SelectTrigger className="w-[170px] bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Status wijzigen…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="concept">Concept</SelectItem>
                <SelectItem value="active">Actief</SelectItem>
                <SelectItem value="published">Gepubliceerd</SelectItem>
              </SelectContent>
            </Select>

            <Select value="" onValueChange={(v) => askBulkAction("category", v, categoryLabels[v as BuildingBlockCategory])}>
              <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Categorie wijzigen…" />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(categoryLabels) as BuildingBlockCategory[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {categoryLabels[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value="" onValueChange={(v) => askBulkAction("block_type", v, blockTypeLabels[v as BuildingBlockType])}>
              <SelectTrigger className="w-[160px] bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Type wijzigen…" />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(blockTypeLabels) as BuildingBlockType[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {blockTypeLabels[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value=""
              onValueChange={(v) =>
                askBulkAction(
                  "provider_id",
                  v,
                  v === "none" ? "Geen partner" : partnerOptions.find(([id]) => id === v)?.[1] ?? v,
                )
              }
            >
              <SelectTrigger className="w-[190px] bg-slate-800 border-slate-700 text-white">
                <SelectValue placeholder="Partner wijzigen…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Geen partner</SelectItem>
                {partnerOptions.map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              size="sm"
              onClick={clearSelection}
              className="ml-auto text-white hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4 mr-1" />
              Selectie wissen
            </Button>
          </div>
        )}

        {/* Table */}
        <div className="bg-white rounded-lg border overflow-hidden">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredBlocks.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Blocks className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Geen bouwstenen gevonden</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[40px]">
                    <Checkbox
                      checked={allInViewSelected ? true : someInViewSelected ? "indeterminate" : false}
                      onCheckedChange={(checked) => toggleSelectAllInView(checked === true)}
                      aria-label="Alle gefilterde bouwstenen selecteren"
                    />
                  </TableHead>
                  <TableHead className="w-[300px]">Bouwsteen</TableHead>
                  <TableHead>Categorie</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Partner</TableHead>
                  <TableHead>Prijs</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Acties</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBlocks.map((block) => (
                  <TableRow key={block.id} data-state={selectedIds.has(block.id) ? "selected" : undefined}>
                    <TableCell>
                      <Checkbox
                        checked={selectedIds.has(block.id)}
                        onCheckedChange={(checked) => toggleSelect(block.id, checked === true)}
                        aria-label={`${block.name} selecteren`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 rounded overflow-hidden bg-muted flex-shrink-0">
                          <img
                            src={getBlockImage(block)}
                            alt={block.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="font-medium">{block.name}</p>
                          {block.short_description && (
                            <p className="text-xs text-muted-foreground line-clamp-1">
                              {block.short_description}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {categoryLabels[block.category]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={block.block_type === "bureau" ? "default" : "secondary"}
                      >
                        {blockTypeLabels[block.block_type]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {block.provider?.name || "—"}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {formatPrice(block)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge 
                        variant="outline"
                        className={statusBadgeStyles[block.status]}
                      >
                        {statusLabels[block.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDuplicate(block)}
                          title="Dupliceren"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(block)}
                          title="Bewerken"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
        
        {/* Stats */}
        <div className="flex gap-4 text-sm text-muted-foreground">
          <span>{filteredBlocks.length} bouwstenen</span>
          <span>•</span>
          <span>{statusCounts.published} gepubliceerd</span>
          <span>•</span>
          <span>{statusCounts.active} actief</span>
          <span>•</span>
          <span>{statusCounts.concept} concept</span>
        </div>
      </div>
      
      <BuildingBlockSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        block={selectedBlock}
      />

      {/* Bevestiging van een bulkactie */}
      <AlertDialog
        open={!!pendingBulkAction}
        onOpenChange={(open) => {
          if (!open && !bulkUpdate.isPending) setPendingBulkAction(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingBulkAction ? bulkFieldLabels[pendingBulkAction.field] : ""} wijzigen voor {selectedIds.size}{" "}
              bouwsteen{selectedIds.size === 1 ? "" : "en"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingBulkAction && (
                <>
                  De {bulkFieldLabels[pendingBulkAction.field].toLowerCase()} van de geselecteerde bouwstenen wordt{" "}
                  <strong>{pendingBulkAction.label}</strong>.
                  {pendingBulkAction.field === "status" && pendingBulkAction.value === "concept" && (
                    <> Concept-bouwstenen zijn niet meer actief en verdwijnen uit deze lijst.</>
                  )}
                  {pendingBulkAction.field === "status" && pendingBulkAction.value === "published" && (
                    <> Gepubliceerde bouwstenen zijn direct zichtbaar voor klanten in de configurator.</>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={bulkUpdate.isPending}>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void runBulkAction();
              }}
              disabled={bulkUpdate.isPending}
            >
              {bulkUpdate.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Toepassen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
};

export default AdminBuildingBlocks;
