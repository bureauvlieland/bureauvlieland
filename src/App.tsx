import { useEffect, lazy, Suspense, type ReactNode } from "react";
import { PrerenderFallback, PrerenderSnapshotConsumer } from "@/components/PrerenderFallback";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ScrollToTop } from "@/components/ScrollToTop";
import { SurfaceTheme } from "@/components/system/SurfaceTheme";
import { MotionConfig } from "framer-motion";
import { SiteStructuredData } from "@/components/seo/SiteStructuredData";
import { ErrorBoundary } from "@/components/ErrorBoundary";

import { CartProvider } from "@/contexts/CartContext";
import { ALL_LANDING_PATHS } from "@/content/landings/paths";
import { PreSalesChatWidget } from "@/components/site/PreSalesChatWidget";
import { FeatureGate } from "@/components/FeatureGate";
import { recordEntryPage } from "@/lib/entryPageTracker";

// Eagerly loaded public pages (landing & SEO critical)
import Index from "./pages/Index";
import { Terms } from "./pages/Terms";
import { PartnerTerms } from "./pages/PartnerTerms";
import NotFound from "./pages/NotFound";
import ComingSoon from "./pages/ComingSoon";
import OnzeWerkwijze from "./pages/OnzeWerkwijze";
import VoorWie from "./pages/VoorWie";
import OverOns from "./pages/OverOns";
import Contact from "./pages/Contact";

// Lazy-loaded public pages
const Catering = lazy(() => import("./pages/Catering"));
const CateringAanvragen = lazy(() => import("./pages/CateringAanvragen"));
const VoorbeeldprogrammaOverzicht = lazy(() => import("./pages/VoorbeeldprogrammaOverzicht"));
const VoorbeeldprogrammaDetail = lazy(() => import("./pages/VoorbeeldprogrammaDetail"));
const VeelgesteldeVragen = lazy(() => import("./pages/VeelgesteldeVragen"));
const LinksPage = lazy(() => import("./pages/Links"));

const Bouwstenen = lazy(() => import("./pages/Bouwstenen"));
const ActiviteitDetail = lazy(() => import("./pages/ActiviteitDetail"));
const ActiviteitenVlieland = lazy(() => import("./pages/ActiviteitenVlieland"));
const Partners = lazy(() => import("./pages/Partners"));
const Programmas = lazy(() => import("./pages/Programmas"));
const Evenementen = lazy(() => import("./pages/Evenementen"));
const Evenement = lazy(() => import("./pages/Evenement"));
const EvenementKassa = lazy(() => import("./pages/EvenementKassa"));
const MijnBestelling = lazy(() => import("./pages/MijnBestelling"));
const LandingRoute = lazy(() => import("./components/landing/LandingRoute"));
const ProgrammaSamenstellen = lazy(() => import("./pages/ProgrammaSamenstellen"));
const SnelAanvragen = lazy(() => import("./pages/SnelAanvragen"));
const ProgrammaOpMaat = lazy(() => import("./pages/ProgrammaOpMaat"));
const SharedProgram = lazy(() => import("./pages/SharedProgram"));
const CustomerProgram = lazy(() => import("./pages/CustomerProgram"));
const Beoordeling = lazy(() => import("./pages/Beoordeling"));
const DoorverwijzingMelding = lazy(() => import("./pages/DoorverwijzingMelding"));
const Referenties = lazy(() => import("./pages/Referenties"));
const ReferentieDetail = lazy(() => import("./pages/ReferentieDetail"));
const ReferentieAkkoord = lazy(() => import("./pages/ReferentieAkkoord"));
const Privacy = lazy(() => import("./pages/Privacy"));
const ParticipantProgram = lazy(() => import("./pages/ParticipantProgram"));
const LogiesAanvragen = lazy(() => import("./pages/LogiesAanvragen"));
const LogiesVlieland = lazy(() => import("./pages/LogiesVlieland"));
const AccommodationQuotes = lazy(() => import("./pages/AccommodationQuotes"));
const ActiviteitenBoeken = lazy(() => import("./pages/ActiviteitenBoeken"));
const BookingStatus = lazy(() => import("./pages/BookingStatus"));
const Betalen = lazy(() => import("./pages/Betalen"));

const Sitemap = lazy(() => import("./pages/Sitemap"));
const Ontwerp = lazy(() => import("./pages/Ontwerp"));
const OntwerpKlantportaal = lazy(() => import("./pages/OntwerpKlantportaal"));
const OntwerpPartnerportaal = lazy(() => import("./pages/OntwerpPartnerportaal"));
const OntwerpBerichtencentrum = lazy(() => import("./pages/OntwerpBerichtencentrum"));
const ConceptRecover = lazy(() => import("./pages/ConceptRecover"));

// Lazy-loaded partner pages
const PartnerPortal = lazy(() => import("./pages/PartnerPortal"));
const PartnerLogin = lazy(() => import("./pages/PartnerLogin"));
const PartnerDashboard = lazy(() => import("./pages/PartnerDashboard"));
const PartnerDashboardRedirect = lazy(() => import("./pages/PartnerDashboard").then((m) => ({ default: m.PartnerDashboardRedirect })));
const PartnerFinance = lazy(() => import("./pages/PartnerFinance"));
const PartnerBlocks = lazy(() => import("./pages/PartnerBlocks"));
const PartnerSettings = lazy(() => import("./pages/PartnerSettings"));
const PartnerAccommodation = lazy(() => import("./pages/PartnerAccommodation"));
const PartnerExtras = lazy(() => import("./pages/PartnerExtras"));
const PartnerRoomTypes = lazy(() => import("./pages/PartnerRoomTypes"));
const PartnerAllotments = lazy(() => import("./pages/PartnerAllotments"));
const PartnerGuides = lazy(() => import("./pages/PartnerGuides"));
const PartnerResetPassword = lazy(() => import("./pages/PartnerResetPassword"));
const PartnerPlanning = lazy(() => import("./pages/PartnerPlanning"));
const PartnerAgreements = lazy(() => import("./pages/PartnerAgreements"));
const PartnerProfile = lazy(() => import("./pages/PartnerProfile"));
const PartnerProject = lazy(() => import("./pages/PartnerProject"));

// Lazy-loaded admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const AdminCRM = lazy(() => import("./pages/admin/AdminCRM"));

const AdminRequestDetail = lazy(() => import("./pages/admin/AdminRequestDetail"));

const AdminPartnerDetail = lazy(() => import("./pages/admin/AdminPartnerDetail"));
const AdminLogs = lazy(() => import("./pages/admin/AdminLogs"));
const AdminMessages = lazy(() => import("./pages/admin/AdminMessages"));
const AdminEmailTemplates = lazy(() => import("./pages/admin/AdminEmailTemplates"));
const AdminCommissions = lazy(() => import("./pages/admin/AdminCommissions"));
const AdminCommissionInvoiceCreate = lazy(() => import("./pages/admin/AdminCommissionInvoiceCreate"));
const AdminCommissionInvoices = lazy(() => import("./pages/admin/AdminCommissionInvoices"));
const AdminBuildingBlocks = lazy(() => import("./pages/admin/AdminBuildingBlocks"));
const AdminLocations = lazy(() => import("./pages/admin/AdminLocations"));
const AdminInvoicing = lazy(() => import("./pages/admin/AdminInvoicing"));
const AdminAccommodation = lazy(() => import("./pages/admin/AdminAccommodation"));
const AdminAccommodationDetail = lazy(() => import("./pages/admin/AdminAccommodationDetail"));
const AdminPartnerProfiles = lazy(() => import("./pages/admin/AdminPartnerProfiles"));
const AdminReviews = lazy(() => import("./pages/admin/AdminReviews"));
const AdminReferenties = lazy(() => import("./pages/admin/AdminReferenties"));
const AdminEvenementen = lazy(() => import("./pages/admin/AdminEvenementen"));
const AdminEvenementDetail = lazy(() => import("./pages/admin/AdminEvenementDetail"));
const AdminWeddingReferrals = lazy(() => import("./pages/admin/AdminWeddingReferrals"));
const AdminPartnerAgreements = lazy(() => import("./pages/admin/AdminPartnerAgreements"));
const AdminProjects = lazy(() => import("./pages/admin/AdminProjects"));
const AdminProgramNew = lazy(() => import("./pages/admin/AdminProgramNew"));
const AdminQuotePreview = lazy(() => import("./pages/admin/AdminQuotePreview"));
const AdminInvoicePreview = lazy(() => import("./pages/admin/AdminInvoicePreview"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminMedia = lazy(() => import("./pages/admin/AdminMedia"));
const AdminTemplates = lazy(() => import("./pages/admin/AdminTemplates"));
const AdminPurchaseInvoices = lazy(() => import("./pages/admin/AdminPurchaseInvoices"));
const AdminPurchaseInvoiceInbox = lazy(() => import("./pages/admin/AdminPurchaseInvoiceInbox"));
const AdminSalesInbox = lazy(() => import("./pages/admin/AdminSalesInbox"));
const AdminPaymentBatches = lazy(() => import("./pages/admin/AdminPaymentBatches"));
const AdminBankStatements = lazy(() => import("./pages/admin/AdminBankStatements"));
const AdminChat = lazy(() => import("./pages/admin/AdminChat"));
const AdminFinancialDashboard = lazy(() => import("./pages/admin/AdminFinancialDashboard"));
const AdminProjectsOverview = lazy(() => import("./pages/admin/AdminProjectsOverview"));
const AdminWerkbank = lazy(() => import("./pages/admin/AdminWerkbank"));
const AdminTickets = lazy(() => import("./pages/admin/AdminTickets"));
const AdminAttribution = lazy(() => import("./pages/admin/AdminAttribution"));
const AdminEmailHealth = lazy(() => import("./pages/admin/AdminEmailHealth"));

/**
 * Grens rond de routes. Een crash in één pagina blijft binnen die pagina,
 * en wegnavigeren herstelt de grens vanzelf (via resetKeys).
 */
const RouteBoundary = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  return (
    <ErrorBoundary name="route" resetKeys={[location.pathname]}>
      {children}
    </ErrorBoundary>
  );
};

const queryClient = new QueryClient();

const App = () => {
  // Record entry page on first load for SEA attribution
  useEffect(() => {
    recordEntryPage();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Sonner />
        <BrowserRouter>
        <CartProvider>
          <ScrollToTop />
          <SurfaceTheme />
          <SiteStructuredData />

          <ErrorBoundary name="presales-chat" fallback={() => null}>
            <PreSalesChatWidget />
          </ErrorBoundary>
          <RouteBoundary>
          <Suspense fallback={<PrerenderFallback />}>
          <PrerenderSnapshotConsumer />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/onze-werkwijze" element={<OnzeWerkwijze />} />
            <Route path="/diensten" element={<Navigate to="/onze-werkwijze" replace />} />
            <Route path="/voor-wie" element={<VoorWie />} />
            <Route path="/samenwerken" element={<Programmas />} />
            <Route path="/bouwstenen" element={<Bouwstenen />} />
            <Route path="/activiteit/:slug" element={<ActiviteitDetail />} />
            <Route path="/activiteiten-vlieland" element={<ActiviteitenVlieland />} />
            <Route path="/programmamodules" element={<Navigate to="/voorbeeldprogrammas" replace />} />
            <Route path="/sitemap" element={<Sitemap />} />
            <Route path="/voorbeeldprogrammas" element={<VoorbeeldprogrammaOverzicht />} />
            <Route path="/voorbeeldprogrammas/:slug" element={<VoorbeeldprogrammaDetail />} />
            <Route path="/referenties" element={<Referenties />} />
            <Route path="/referenties/:slug" element={<ReferentieDetail />} />
            <Route path="/veelgestelde-vragen" element={<VeelgesteldeVragen />} />
            <Route path="/faq" element={<Navigate to="/veelgestelde-vragen" replace />} />
            <Route path="/links" element={<LinksPage />} />

            <Route path="/partners" element={<Partners />} />
            <Route path="/catering" element={<Catering />} />
            <Route path="/catering-aanvragen" element={<CateringAanvragen />} />
            <Route path="/over-ons" element={<OverOns />} />
            <Route path="/evenementen" element={<Evenementen />} />
            <Route path="/evenementen/:slug" element={<Evenement />} />
            <Route path="/evenementen/:slug/bestellen" element={<EvenementKassa />} />
            <Route path="/mijn-bestelling/:token" element={<MijnBestelling />} />
            <Route path="/contact" element={<Contact />} />
            {/* Het offerteformulier is opgegaan in het ene aanvraagformulier (plan klantreis en ondertekening, fase 2). */}
            <Route path="/offerte" element={<Navigate to="/programma-op-maat" replace />} />
            <Route path="/algemene-voorwaarden" element={<Terms />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/partner-voorwaarden" element={<PartnerTerms />} />
            {ALL_LANDING_PATHS.map((path) => (
              <Route key={path} path={path} element={<LandingRoute path={path} />} />
            ))}
            <Route path="/programma-samenstellen" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <ProgrammaSamenstellen />
              </FeatureGate>
            } />
            <Route path="/programma-op-maat" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <ProgrammaOpMaat />
              </FeatureGate>
            } />
            <Route path="/aanvraag" element={<Navigate to="/programma-op-maat" replace />} />
            <Route path="/snel-aanvragen" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <SnelAanvragen />
              </FeatureGate>
            } />
            <Route path="/logies-vlieland" element={<LogiesVlieland />} />
            <Route path="/activiteiten-boeken" element={<ActiviteitenBoeken />} />
            <Route path="/boeking-status" element={<BookingStatus />} />
            <Route path="/betalen/:invoiceId" element={<Betalen />} />

            <Route path="/logies-aanvragen" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <LogiesAanvragen />
              </FeatureGate>
            } />
            <Route path="/programma/:shareCode" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <SharedProgram />
              </FeatureGate>
            } />
            <Route path="/mijn-programma/:token" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <CustomerProgram />
              </FeatureGate>
            } />
            <Route path="/programma-deelnemers/:token" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <ParticipantProgram />
              </FeatureGate>
            } />
            <Route path="/beoordeling/:token" element={<Beoordeling />} />
            <Route path="/doorverwijzing/:token" element={<DoorverwijzingMelding />} />
            <Route path="/referentie-akkoord/:token" element={<ReferentieAkkoord />} />
            <Route path="/concept/:token" element={<ConceptRecover />} />
            <Route path="/mijn-logies/:token" element={
              <FeatureGate featureKey="customer_portal_enabled">
                <AccommodationQuotes />
              </FeatureGate>
            } />
            {/* Coming soon page */}
            <Route path="/binnenkort" element={<ComingSoon />} />
            <Route path="/partner" element={<Navigate to="/partner/login" replace />} />
            <Route path="/partner/login" element={<PartnerLogin />} />
            <Route path="/partner/:token" element={<PartnerPortal />} />
            <Route path="/partner/dashboard" element={<PartnerDashboardRedirect />} />
            <Route path="/partner/werkbank" element={<PartnerDashboard tab="werkbank" />} />
            <Route path="/partner/projecten" element={<PartnerDashboard tab="projecten" />} />
            <Route path="/partner/project/:id" element={<PartnerProject mode="activities" />} />
            <Route path="/partner/logies/:id" element={<PartnerProject mode="accommodation" />} />
            <Route path="/partner/profiel" element={<PartnerProfile />} />
            <Route path="/partner/aanbod" element={<PartnerBlocks />} />
            <Route path="/partner/facturatie" element={<PartnerFinance />} />
            <Route path="/partner/instellingen" element={<PartnerSettings />} />
            <Route path="/partner/logies" element={<PartnerAccommodation />} />
            <Route path="/partner/extras" element={<PartnerExtras />} />
            <Route path="/partner/kamersoorten" element={<PartnerRoomTypes />} />
            <Route path="/partner/allotments" element={<PartnerAllotments />} />
            <Route path="/partner/handleidingen" element={<PartnerGuides />} />
            <Route path="/partner/planning" element={<PartnerPlanning />} />
            <Route path="/partner/afspraken" element={<PartnerAgreements />} />
            <Route path="/partner/reset-password" element={<PartnerResetPassword />} />
            {/* Admin routes */}
            <Route path="/admin" element={<Navigate to="/admin/werkbank" replace />} />
            <Route path="/admin/werkbank" element={<AdminWerkbank />} />
            <Route path="/admin/dashboard" element={<Navigate to="/admin/werkbank" replace />} />
            <Route path="/admin/projecten" element={<AdminProjectsOverview />} />
            <Route path="/admin/tickets" element={<AdminTickets />} />
            <Route path="/admin/attributie" element={<AdminAttribution />} />
            <Route path="/admin/logies-aanvragen" element={<Navigate to="/admin/werkbank?kind=logies" replace />} />
            <Route path="/admin/programma-nieuw" element={<AdminProgramNew />} />
            <Route path="/admin/crm" element={<AdminCRM />} />
            <Route path="/admin/partners" element={<Navigate to="/admin/crm?tab=partners" replace />} />
            <Route path="/admin/aanvragen" element={<Navigate to="/admin/werkbank" replace />} />
            {/* Legacy page routes still mounted for direct access; sidebar links removed in favour of Werkbank. */}
            <Route path="/admin/dashboard-legacy" element={<AdminDashboard />} />
            <Route path="/admin/projecten-legacy" element={<AdminProjects />} />
            <Route path="/admin/aanvragen/:id" element={<AdminRequestDetail />} />
            <Route path="/admin/projecten/:id" element={<AdminRequestDetail />} />
            <Route path="/admin/projecten/:id/offerte-preview" element={<AdminQuotePreview />} />
            <Route path="/admin/aanvragen/:id/factuur" element={<AdminInvoicePreview />} />
            <Route path="/admin/projecten/:id/factuur" element={<AdminInvoicePreview />} />
            {/* AdminPartners removed — /admin/partners redirects to /admin/crm?tab=partners above */}
            <Route path="/admin/partners/:id" element={<AdminPartnerDetail />} />
            <Route path="/admin/todos" element={<Navigate to="/admin/werkbank" replace />} />
            <Route path="/admin/todos-legacy" element={<Navigate to="/admin/werkbank" replace />} />
            <Route path="/admin/logs" element={<AdminLogs />} />
            <Route path="/admin/berichten" element={<AdminMessages />} />
            <Route path="/admin/berichten/templates" element={<AdminEmailTemplates />} />
            <Route path="/admin/commissies" element={<AdminCommissions />} />
            <Route path="/admin/commissies/factuur-maken" element={<AdminCommissionInvoiceCreate />} />
            <Route path="/admin/commissies/facturen" element={<AdminCommissionInvoices />} />
            <Route path="/admin/facturatie" element={<AdminInvoicing />} />
            <Route path="/admin/inkoopfacturen" element={<AdminPurchaseInvoices />} />
            <Route path="/admin/inkoopfacturen/inbox" element={<AdminPurchaseInvoiceInbox />} />
            <Route path="/admin/sales-inbox" element={<AdminSalesInbox />} />
            <Route path="/admin/betaalbatches" element={<AdminPaymentBatches />} />
            <Route path="/admin/bankafschriften" element={<AdminBankStatements />} />
            <Route path="/admin/bouwstenen" element={<AdminBuildingBlocks />} />
            <Route path="/admin/locaties" element={<AdminLocations />} />
            <Route path="/admin/templates" element={<AdminTemplates />} />
            <Route path="/admin/media" element={<AdminMedia />} />
            <Route path="/admin/logies" element={<Navigate to="/admin/werkbank?kind=logies" replace />} />
            <Route path="/admin/logies-legacy" element={<AdminAccommodation />} />
            <Route path="/admin/partnerprofielen" element={<AdminPartnerProfiles />} />
            <Route path="/admin/beoordelingen" element={<AdminReviews />} />
            <Route path="/admin/referenties" element={<AdminReferenties />} />
            <Route path="/admin/evenementen" element={<AdminEvenementen />} />
            <Route path="/admin/evenementen/:id" element={<AdminEvenementDetail />} />
            <Route path="/admin/bruiloften" element={<AdminWeddingReferrals />} />
            <Route path="/admin/partnerafspraken" element={<AdminPartnerAgreements />} />
            <Route path="/admin/logiesprofielen" element={<Navigate to="/admin/partnerprofielen" replace />} />
            <Route path="/admin/logies/:id" element={<AdminAccommodationDetail />} />
            <Route path="/admin/instellingen" element={<AdminSettings />} />
            <Route path="/admin/chat" element={<AdminChat />} />
            <Route path="/admin/financieel" element={<AdminFinancialDashboard />} />
            <Route path="/admin/email-health" element={<AdminEmailHealth />} />
            <Route path="/admin/planning" element={<Navigate to="/admin/projecten?tab=kalender" replace />} />
            {/* Referentiepagina van het ontwerpsysteem, alleen buiten productie (previews en lokaal). */}
            {import.meta.env.MODE !== "production" && <Route path="/ontwerp" element={<Ontwerp />} />}
            {import.meta.env.MODE !== "production" && <Route path="/ontwerp/klantportaal" element={<OntwerpKlantportaal />} />}
            {import.meta.env.MODE !== "production" && <Route path="/ontwerp/partnerportaal" element={<OntwerpPartnerportaal />} />}
            {import.meta.env.MODE !== "production" && <Route path="/ontwerp/berichtencentrum" element={<OntwerpBerichtencentrum />} />}
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </RouteBoundary>
        </CartProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
    </MotionConfig>
  );
};

export default App;
