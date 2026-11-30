import { LoaderCircle } from "lucide-react";

export function LoadingState({ label = "Loading your notebook..." }: { label?: string }) {
  return (
    <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 text-sm text-muted">
      <LoaderCircle className="animate-spin text-forest" size={24} />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-800">
      <p className="font-semibold">Something didn’t load.</p>
      <p className="mt-1 leading-6">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-bold text-red-800 shadow-sm hover:bg-red-100">
          Try again
        </button>
      )}
    </div>
  );
}
