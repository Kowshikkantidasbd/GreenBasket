import { Leaf } from 'lucide-react';

export function FullScreenLoader({ label = 'Loading GreenBasket...' }: { label?: string }) {
  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center bg-[#FAF9F6] px-6 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 mb-4">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-900 text-white">
          <Leaf className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="font-display text-2xl font-semibold tracking-tight text-zinc-900">
          GreenBasket
        </span>
      </div>
      <div className="w-44 h-1 rounded-full bg-zinc-200 overflow-hidden mb-3">
        <div className="h-full w-1/2 bg-emerald-800 animate-pulse rounded-full" />
      </div>
      <p className="text-sm text-zinc-500">{label}</p>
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
