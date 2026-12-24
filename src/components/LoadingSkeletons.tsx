import { Leaf } from 'lucide-react';

export function FullScreenLoader({
  label = 'Loading GreenBasket...',
  overlay = false,
}: {
  label?: string;
  overlay?: boolean;
}) {
  return (
    <div
      className={`${
        overlay ? 'fixed inset-0 z-[70]' : 'min-h-screen'
      } flex flex-col items-center justify-center bg-[#FAF9F6] px-6 text-center`}
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-5 flex items-center justify-center">
        <span
          className="absolute h-16 w-16 rounded-2xl border border-emerald-800/15 animate-ping"
          aria-hidden="true"
        />
        <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-900 text-white shadow-lg shadow-emerald-950/20">
          <Leaf className="h-7 w-7" strokeWidth={2.1} aria-hidden="true" />
        </span>
      </div>
      <p className="font-display text-2xl font-semibold tracking-tight text-zinc-900 mb-4">
        GreenBasket
      </p>
      <div className="relative w-48 h-1.5 rounded-full bg-zinc-200/90 overflow-hidden mb-3">
        <div className="h-full w-1/2 bg-gradient-to-r from-emerald-900 via-emerald-600 to-emerald-900 rounded-full animate-pulse" />
      </div>
      <p className="text-xs font-medium text-zinc-500">{label}</p>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col animate-pulse">
      <div className="aspect-[4/3] w-full bg-zinc-100" />
      <div className="p-5 flex-1 flex flex-col gap-3">
        <div className="h-3 w-2/3 bg-zinc-100 rounded" />
        <div className="h-5 w-4/5 bg-zinc-200 rounded" />
        <div className="mt-auto pt-3 flex items-center justify-between border-t border-zinc-100">
          <div className="h-5 w-16 bg-zinc-200 rounded" />
          <div className="h-9 w-24 bg-zinc-100 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-xl border border-zinc-200 bg-white p-5 h-28">
            <div className="h-3 w-24 bg-zinc-100 rounded mb-4" />
            <div className="h-7 w-16 bg-zinc-200 rounded" />
          </div>
        ))}
      </div>
      <div className="rounded-xl border border-zinc-200 bg-white p-6 h-64" />
    </div>
  );
}
