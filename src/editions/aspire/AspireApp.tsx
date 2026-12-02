// Entry point for the Aspire Health pilot demo edition, mounted at /aspire/* in the shared router.
import { useEffect } from "react";
import { NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import { RotateCcw } from "lucide-react";
import { ImageWithFallback } from "../../app/components/figma/ImageWithFallback";
import officialLogo from "../../imports/2.png";
import { ASPIRE_EDITION } from "./config";
import { AspireProvider, useAspire } from "./store";
import { PrototypeBadge } from "./ui";
import { AspireLanding } from "./AspireLanding";
import { PatientApp } from "./patient/PatientApp";
import { PractitionerApp } from "./practitioner/PractitionerApp";
import { ManufacturerPreview } from "./manufacturer/ManufacturerPreview";
import { FeedbackButton } from "./feedback/FeedbackDialog";

const ROLES = [
  { to: "patient", label: "Patient" },
  { to: "practitioner", label: "Practitioner" },
] as const;

function ResetDemoButton() {
  const { dispatch } = useAspire();
  return (
    <button
      onClick={() => { if (window.confirm("Reset all demo data in this browser to the original illustrative records?")) dispatch({ type: "reset" }); }}
      title="Reset demo data"
      className="hidden items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-bold text-[#5E767E] hover:bg-[#123F52]/5 md:inline-flex"
    >
      <RotateCcw className="size-3.5" /> Reset demo
    </button>
  );
}

/** Persistent top bar: brand, prototype label, role switcher, feedback. */
export function AspireTopBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const onManufacturer = location.pathname.includes("/aspire/manufacturer");
  return (
    <header className="sticky top-0 z-[60] border-b border-[#123F52]/10 bg-white/95 backdrop-blur-md print:hidden">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-5">
        <button onClick={() => navigate("/aspire")} className="flex items-center gap-2.5 rounded-lg text-left" title="Aspire demo home">
          <ImageWithFallback src={officialLogo} alt="mentAImage" className="h-7 w-auto object-contain" />
          <span className="hidden border-l border-[#123F52]/15 pl-2.5 leading-tight lg:block">
            <span className="block text-[13px] font-bold text-[#123F52]">PulseKey™ Practitioner Edition</span>
            <span className="block text-[10px] font-semibold text-[#5E767E]">Proposed pilot demo · Aspire Health</span>
          </span>
        </button>
        <PrototypeBadge className="hidden sm:inline-flex" />
        <nav className="order-last flex w-full items-center gap-1 rounded-xl bg-[#EEF4F2] p-1 sm:order-none sm:ml-auto sm:w-auto" aria-label="Demo role">
          {ROLES.map((role) => (
            <NavLink key={role.to} to={`/aspire/${role.to}`}
              className={({ isActive }) => `flex-1 rounded-lg px-3 py-1.5 text-center text-xs font-bold transition sm:flex-none ${isActive ? "bg-[#123F52] text-white" : "text-[#4B6A73] hover:bg-white"}`}>
              {role.label}
            </NavLink>
          ))}
          {onManufacturer && <span className="flex-1 rounded-lg bg-[#123F52] px-3 py-1.5 text-center text-xs font-bold text-white sm:flex-none">Manufacturer preview</span>}
        </nav>
        <div className="ml-auto flex items-center gap-1 sm:ml-0">
          <ResetDemoButton />
          <FeedbackButton compact />
        </div>
      </div>
      <div className="border-t border-[#E0A100]/25 bg-[#FFF8E3] px-3 py-1 text-center text-[10px] font-semibold text-[#7A5D0E] sm:hidden">
        Prototype · Illustrative data only
      </div>
    </header>
  );
}

function AspireRoutes() {
  useEffect(() => {
    const previous = document.title;
    document.title = "PulseKey™ · Aspire Health pilot demo (prototype)";
    return () => { document.title = previous; };
  }, []);
  return (
    <div className="min-h-screen bg-[#F5F8F6] text-[#20343C]" data-edition={ASPIRE_EDITION.id}>
      <Routes>
        <Route index element={<AspireLanding />} />
        <Route path="patient/*" element={<><AspireTopBar /><PatientApp /></>} />
        <Route path="practitioner/*" element={<><AspireTopBar /><PractitionerApp /></>} />
        <Route path="manufacturer/*" element={<><AspireTopBar /><ManufacturerPreview /></>} />
        <Route path="*" element={<AspireLanding />} />
      </Routes>
    </div>
  );
}

export default function AspireApp() {
  return (
    <AspireProvider>
      <AspireRoutes />
    </AspireProvider>
  );
}
