import { useCallback, useEffect, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  Leaf,
  Plus,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { notebookApi } from "../api/notebook";
import { ErrorState, LoadingState } from "../components/LoadState";
import SubjectDialog from "../components/SubjectDialog";
import type { Subject } from "../types";

const subjectAccents = [
  { icon: BookOpen, color: "bg-[#e4f2eb] text-[#377b61]", tint: "bg-[#f0f7f2]" },
  { icon: FlaskConical, color: "bg-[#edf0fb] text-[#5b69a1]", tint: "bg-[#f5f6fb]" },
  { icon: Leaf, color: "bg-[#fff0df] text-[#bd7b32]", tint: "bg-[#fff8ee]" },
];

export default function DashboardPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadSubjects = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSubjects(await notebookApi.listSubjects());
    } catch (requestError) {
      setError(getErrorMessage(requestError, "We couldn't load your subjects."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  function onSubjectCreated(subject: Subject) {
    setDialogOpen(false);
    setSubjects((current) => [...current, subject]);
  }

  return (
    <>
      <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
        <div>
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-[#e5ebe5] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#668276]">
            <Sparkles size={13} className="text-[#d59b48]" />
            A little more focus, every day
          </div>
          <h1 className="text-[30px] font-bold tracking-[-0.04em] text-ink sm:text-[38px]">Welcome to your study space.</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-[15px]">
            Your ideas, classes, and notes gathered in one calm place.
          </p>
        </div>
        <button
          onClick={() => setDialogOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#154e45]"
        >
          <Plus size={17} /> New subject
        </button>
      </div>

      <section id="subjects" className="scroll-mt-24">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">Your subjects</h2>
            <p className="mt-1 text-xs text-muted">
              {subjects.length === 1 ? "One place to keep learning." : "Choose a subject to pick up where you left off."}
            </p>
          </div>
          {!loading && !error && subjects.length > 0 && (
            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted ring-1 ring-line">
              {subjects.length} {subjects.length === 1 ? "subject" : "subjects"}
            </span>
          )}
        </div>

        {loading ? (
          <LoadingState label="Gathering your subjects..." />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadSubjects()} />
        ) : subjects.length === 0 ? (
          <div className="relative overflow-hidden rounded-3xl border border-dashed border-[#d6dfd8] bg-white px-6 py-14 text-center sm:py-20">
            <div className="absolute -right-10 -top-16 h-48 w-48 rounded-full bg-[#f0f7f2]" />
            <div className="relative mx-auto grid h-16 w-16 place-items-center rounded-[22px] bg-mint text-forest">
              <BookOpen size={27} strokeWidth={1.8} />
            </div>
            <h3 className="relative mt-5 text-xl font-bold tracking-tight text-ink">A fresh page is waiting.</h3>
            <p className="relative mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              Create your first subject to start building a notebook that feels like yours.
            </p>
            <button
              onClick={() => setDialogOpen(true)}
              className="relative mt-6 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#154e45]"
            >
              <Plus size={17} /> Create your first subject
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {subjects.map((subject, index) => {
              const accent = subjectAccents[index % subjectAccents.length];
              const Icon = accent.icon;
              return (
                <Link
                  to={`/subjects/${subject.id}`}
                  key={subject.id}
                  className="group rounded-2xl border border-line bg-white p-5 transition duration-200 hover:-translate-y-0.5 hover:border-[#cbd9ce] hover:shadow-soft"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className={`grid h-11 w-11 place-items-center rounded-2xl ${accent.color}`}>
                      <Icon size={20} strokeWidth={1.9} />
                    </span>
                    <span className="grid h-8 w-8 place-items-center rounded-full text-muted transition group-hover:bg-mint group-hover:text-forest">
                      <ArrowUpRight size={17} />
                    </span>
                  </div>
                  <h3 className="text-[16px] font-bold text-ink">{subject.name}</h3>
                  <p className="mt-1.5 min-h-10 text-sm leading-5 text-muted">
                    {subject.description || "A space for your notes and ideas."}
                  </p>
                  <div className={`mt-5 h-1 w-full overflow-hidden rounded-full ${accent.tint}`}>
                    <div className={`h-full w-1/3 rounded-full ${accent.color.split(" ")[0]}`} />
                  </div>
                  <p className="mt-3 text-[11px] font-medium text-[#96a09b]">
                    Created {new Date(subject.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </p>
                </Link>
              );
            })}
            <button
              onClick={() => setDialogOpen(true)}
              className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#d6dfd8] bg-[#fbfcfa] p-5 text-muted transition hover:border-forest hover:bg-white hover:text-forest"
            >
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-[#dfe6df] bg-white">
                <Plus size={20} />
              </span>
              <span className="mt-3 text-sm font-semibold">Add another subject</span>
              <span className="mt-1 text-xs">Make room for a new class</span>
            </button>
          </div>
        )}
      </section>

      {dialogOpen && <SubjectDialog onClose={() => setDialogOpen(false)} onSaved={onSubjectCreated} />}
    </>
  );
}
