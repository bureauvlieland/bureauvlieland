import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { AppSetting, AppSettingsMap, FeeTier } from "@/types/appSettings";
import { 
  FALLBACK_SETTINGS, 
  getCoordinationFee as calcCoordinationFee,
  getVatRate as calcVatRate,
  getDefaultCommissionRate as calcDefaultCommissionRate,
} from "@/lib/appSettings";
import { parseCommissionDefaults } from "@/lib/commissionDefaults";

export function useAppSettings() {
  const queryClient = useQueryClient();

  const { data: rawSettings, isLoading, error } = useQuery({
    queryKey: ["app-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_settings")
        .select("*");
      
      if (error) throw error;
      return data as AppSetting[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes cache
  });

  // Convert raw settings array to typed map
  const settings: Partial<AppSettingsMap> = rawSettings?.reduce((acc, setting) => {
    acc[setting.id as keyof AppSettingsMap] = setting.value as never;
    return acc;
  }, {} as Partial<AppSettingsMap>) ?? {};

  // Merged settings with fallbacks
  const mergedSettings: AppSettingsMap = {
    ...FALLBACK_SETTINGS,
    ...settings,
  };

  // Update mutation
  const updateSetting = useMutation({
    mutationFn: async ({ id, value }: { id: string; value: unknown }) => {
      const { error } = await supabase
        .from("app_settings")
        .update({ 
          value: value as never,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["app-settings"] });
      toast.success("Instelling opgeslagen");
    },
    onError: (error) => {
      console.error("Failed to update setting:", error);
      toast.error("Kon instelling niet opslaan");
    },
  });

  // Get a specific setting value with fallback
  const getSetting = <T = unknown>(id: string, fallback: T): T => {
    const setting = rawSettings?.find(s => s.id === id);
    if (!setting) return fallback;
    
    // Handle JSON-wrapped strings
    const val = setting.value;
    if (typeof val === "string") {
      // Remove surrounding quotes if present
      return val.replace(/^"|"$/g, "") as unknown as T;
    }
    return val as T;
  };

  return {
    // Raw data
    rawSettings,
    settings: mergedSettings,
    isLoading,
    error,

    // Mutations
    updateSetting,

    // Helper functions with cached settings
    getCoordinationFee: (numberOfPeople: number) => 
      calcCoordinationFee(numberOfPeople, mergedSettings.coordination_fee_tiers),
    
    getVatRate: (type: "standard" | "accommodation") => 
      calcVatRate(type, mergedSettings),
    
    /** Standaardpercentage op een peildatum; alleen voor partners zonder eigen percentage. */
    getDefaultCommissionRate: (kind: "activity" | "lodging" | "fb", bookingDate?: string | null) =>
      calcDefaultCommissionRate(kind, mergedSettings, bookingDate),

    /** De periodes uit de instelling, gecontroleerd en gesorteerd. */
    commissionDefaults: parseCommissionDefaults(mergedSettings.commission_defaults),

    // Fee tiers for display
    feeTiers: mergedSettings.coordination_fee_tiers as FeeTier[],

    // Get arbitrary setting
    getSetting,
  };
}
