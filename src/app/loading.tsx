export default function Loading() {
  return (
    <div className="container-page py-8">
      <div className="skeleton h-5 w-40 rounded" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="rounded-2xl border border-ink-100 bg-white p-3">
            <div className="skeleton aspect-square w-full rounded-xl" />
            <div className="skeleton mt-3 h-3 w-3/4 rounded" />
            <div className="skeleton mt-2 h-3 w-1/3 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
