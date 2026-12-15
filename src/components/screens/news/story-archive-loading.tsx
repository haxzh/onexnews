export default function StoryArchiveLoading() {
  return (
    <main aria-busy="true" className="min-h-screen bg-[#f7f8fa] text-[#111820]">
      <header className="bg-[#09234b] text-white">
        <div className="mx-auto max-w-[1440px] px-5 py-10 sm:px-8 sm:py-14">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[.2em] text-white/60">ONEXNEWS / Newsroom</p>
          <p role="status" className="font-serif text-4xl font-bold tracking-[-.035em] sm:text-5xl">Loading stories…</p>
          <div aria-hidden="true" className="mt-4 h-4 max-w-xl animate-pulse bg-white/15" />
        </div>
      </header>
      <div aria-hidden="true" className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-10 lg:py-11">
        <div className="hidden h-64 animate-pulse border-t-2 border-[#111820] bg-white lg:block" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="animate-pulse border border-[#e1e5ea] bg-white">
              <div className="aspect-[16/10] bg-[#e7ebef]" />
              <div className="space-y-3 p-5">
                <div className="h-3 w-1/4 bg-[#e7ebef]" />
                <div className="h-5 w-full bg-[#e7ebef]" />
                <div className="h-5 w-4/5 bg-[#e7ebef]" />
                <div className="h-3 w-2/3 bg-[#e7ebef]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
