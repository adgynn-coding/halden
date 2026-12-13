export default function AppLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement en cours"
      className="space-y-6"
    >
      <div className="grid grid-cols-2 border-y border-hairline">
        <div className="py-5 pr-4">
          <div className="h-3 w-28 rounded-sm bg-surface-hover" />
          <div className="mt-3 h-8 w-12 rounded-sm bg-surface-hover" />
        </div>
        <div className="border-l border-hairline py-5 pl-6">
          <div className="h-3 w-20 rounded-sm bg-surface-hover" />
          <div className="mt-3 h-8 w-12 rounded-sm bg-surface-hover" />
        </div>
      </div>

      <div className="divide-y divide-hairline border-b border-hairline">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="space-y-2 py-4">
            <div className="h-4 w-48 rounded-sm bg-surface-hover" />
            <div className="h-3 w-64 rounded-sm bg-surface-hover" />
          </div>
        ))}
      </div>
    </div>
  );
}
