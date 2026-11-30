import { useState } from "react";
import {
  BookOpen,
  ChevronRight,
  LayoutDashboard,
  Menu,
  Plus,
  X,
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import type { Subject } from "../types";
import SubjectDialog from "./SubjectDialog";

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  function onSubjectCreated(subject: Subject) {
    setSubjectDialogOpen(false);
    navigate(`/subjects/${subject.id}`);
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        className="flex items-center gap-3 px-6 pb-8 pt-7"
        onClick={() => setMobileOpen(false)}
      >
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-forest text-white shadow-sm">
          <BookOpen size={20} strokeWidth={2.2} />
        </span>
        <span>
          <span className="block text-[15px] font-bold tracking-tight text-ink">Global Notebook</span>
          <span className="mt-0.5 block text-[11px] font-medium tracking-wide text-muted">YOUR STUDY SPACE</span>
        </span>
      </Link>

      <div className="px-4">
        <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.15em] text-[#9aa39f]">
          Workspace
        </p>
        <nav className="space-y-1" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                isActive && !location.hash
                  ? "bg-mint text-forest"
                  : "text-[#65726e] hover:bg-[#f1f4f1] hover:text-ink"
              }`
            }
          >
            <LayoutDashboard size={18} />
            Dashboard
          </NavLink>
          <NavLink
            to="/#subjects"
            onClick={() => setMobileOpen(false)}
            className={() =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                location.hash === "#subjects"
                  ? "bg-mint text-forest"
                  : "text-[#65726e] hover:bg-[#f1f4f1] hover:text-ink"
              }`
            }
          >
            <BookOpen size={18} />
            Subjects
          </NavLink>
        </nav>

        <button
          onClick={() => setSubjectDialogOpen(true)}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#cbd6cf] px-3 py-2.5 text-sm font-semibold text-forest transition hover:border-forest hover:bg-mint"
        >
          <Plus size={17} />
          Add subject
        </button>
      </div>

      <div className="mt-auto px-5 pb-5">
        <div className="rounded-2xl border border-[#e7ebe7] bg-[#f7f9f6] p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-ink">
            <span className="h-2 w-2 rounded-full bg-[#63a98b]" />
            A quieter way to study
          </div>
          <p className="text-xs leading-5 text-muted">
            Keep your classes, chapters, and polished notes together in one place.
          </p>
          <div className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-forest">
            Make space to learn <ChevronRight size={13} />
          </div>
        </div>
        <div className="px-1 pt-4 text-[11px] text-[#9aa39f]">Global Notebook · Student workspace</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] border-r border-line bg-white lg:block">
        {sidebar}
      </aside>

      <div className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest text-white">
            <BookOpen size={18} />
          </span>
          <span className="text-sm font-bold text-ink">Global Notebook</span>
        </Link>
        <button
          onClick={() => setMobileOpen((open) => !open)}
          className="grid h-10 w-10 place-items-center rounded-xl text-ink hover:bg-paper"
          aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Close navigation overlay"
            className="absolute inset-0 bg-ink/25"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white shadow-soft">{sidebar}</aside>
        </div>
      )}

      <main className="min-h-[calc(100vh-4rem)] lg:ml-[258px] lg:min-h-screen">
        <div className="mx-auto w-full max-w-[1240px] px-5 py-7 sm:px-8 sm:py-10 xl:px-12">
          <Outlet />
        </div>
      </main>

      {subjectDialogOpen && (
        <SubjectDialog
          onClose={() => setSubjectDialogOpen(false)}
          onSaved={onSubjectCreated}
        />
      )}
    </div>
  );
}
