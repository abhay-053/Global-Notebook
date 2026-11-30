import { ArrowLeft, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center text-center">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-mint text-forest">
        <BookOpen size={25} />
      </span>
      <p className="mt-5 text-xs font-bold uppercase tracking-[0.16em] text-muted">404 · Page not found</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">This page isn’t in your notebook.</h1>
      <Link to="/" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#154e45]">
        <ArrowLeft size={15} /> Back to dashboard
      </Link>
    </div>
  );
}
