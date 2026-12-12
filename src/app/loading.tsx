export default function Loading() {
  return (
    <main
      role="status"
      aria-busy="true"
      className="min-h-[calc(100dvh-3.5rem)] bg-[#F8FAFC] md:min-h-[calc(100dvh-4rem)]"
    >
      <span className="sr-only">Chargement de la page...</span>
      <div
        aria-hidden="true"
        className="mx-auto max-w-7xl animate-pulse space-y-6 px-3.5 py-5 sm:px-6 md:py-8 lg:px-8"
      >
        <div className="h-4 w-28 rounded bg-slate-200" />
        <div className="h-8 w-2/3 max-w-sm rounded-lg bg-slate-200" />
        <div className="h-4 w-full max-w-xl rounded bg-slate-200" />
        <div className="grid gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-36 rounded-2xl border border-slate-200 bg-white" />
          <div className="h-36 rounded-2xl border border-slate-200 bg-white" />
          <div className="h-36 rounded-2xl border border-slate-200 bg-white" />
        </div>
        <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
      </div>
    </main>
  );
}
