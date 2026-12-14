import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Clock3,
  Flame,
  Globe2,
  Menu,
  Search,
  TrendingUp,
  Zap,
} from "lucide-react";

const stories = [
  {
    category: "TECHNOLOGY",
    time: "12 min ago",
    title: "The next wave of AI is being built around the way people actually work",
    excerpt: "From smarter assistants to more capable tools, a new chapter in everyday computing is taking shape.",
    image: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1000&q=85",
    author: "Maya Collins",
    tone: "bg-violet-100 text-violet-700",
  },
  {
    category: "BUSINESS",
    time: "38 min ago",
    title: "Markets look ahead as global businesses rethink their growth plans",
    excerpt: "Leaders are balancing new opportunities with a changing economic landscape.",
    image: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=900&q=85",
    author: "Daniel Brooks",
    tone: "bg-emerald-100 text-emerald-700",
  },
  {
    category: "WORLD",
    time: "1 hr ago",
    title: "Cities are reimagining public spaces for a more connected future",
    excerpt: "Urban planners are exploring greener, more accessible ways to bring communities together.",
    image: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?auto=format&fit=crop&w=900&q=85",
    author: "Aisha Khan",
    tone: "bg-sky-100 text-sky-700",
  },
  {
    category: "SCIENCE",
    time: "2 hrs ago",
    title: "Inside the research changing how we understand our planet",
    excerpt: "A closer look at the discoveries helping scientists map a more resilient future.",
    image: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?auto=format&fit=crop&w=900&q=85",
    author: "Noah Williams",
    tone: "bg-amber-100 text-amber-700",
  },
];

const topics = ["World", "Business", "Technology", "Politics", "Science", "Culture", "Sports"];

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-6 flex items-end justify-between gap-4">
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-red-600">{eyebrow}</p>
        <h2 className="font-serif text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{title}</h2>
      </div>
      <a href="#latest" className="mb-1 hidden items-center gap-2 text-xs font-bold text-slate-600 transition hover:text-red-600 sm:flex">
        View all <ArrowRight size={15} />
      </a>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f7f7f5] text-slate-950">
      <div className="bg-[#101827] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-2 text-[10px] font-semibold tracking-wide sm:px-8">
          <div className="flex items-center gap-2 text-white/75"><span className="h-1.5 w-1.5 rounded-full bg-red-500" /> THE DAILY BRIEFING <span className="hidden text-white/35 sm:inline">|</span><span className="hidden text-white/55 sm:inline">Independent perspective. Clear reporting.</span></div>
          <div className="flex items-center gap-4 text-white/65"><span>MONDAY EDITION</span><a href="#newsletter" className="text-white transition hover:text-red-300">GET THE NEWSLETTER ↗</a></div>
        </div>
      </div>

      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#f7f7f5]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <a href="#" className="group flex items-center gap-2" aria-label="ONEXNEWS home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-600/20"><Zap size={22} fill="currentColor" /></span>
            <span className="text-[22px] font-black tracking-[-0.07em]">ONEX<span className="text-red-600">NEWS</span><span className="ml-1 align-top text-[9px] font-bold tracking-normal text-slate-400">®</span></span>
          </a>
          <nav className="hidden items-center gap-7 lg:flex">
            {topics.map((topic) => <a key={topic} href={`#${topic.toLowerCase()}`} className="text-[12px] font-bold text-slate-600 transition hover:text-red-600">{topic}</a>)}
          </nav>
          <div className="flex items-center gap-2">
            <a href="#latest" className="hidden rounded-full border border-slate-300 px-4 py-2.5 text-xs font-bold transition hover:border-slate-950 sm:inline-flex">Explore stories</a>
            <a href="#newsletter" className="rounded-full bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-600">Subscribe <ArrowUpRight className="ml-1 inline" size={13} /></a>
            <button aria-label="Open menu" className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 lg:hidden"><Menu size={18} /></button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 pb-10 pt-8 sm:px-8 sm:pt-12">
        <div className="mb-7 flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-red-600"><Flame size={14} fill="currentColor" /> Today&apos;s perspective</div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400">News that moves you forward</div>
        </div>
        <div className="grid gap-7 lg:grid-cols-[1.5fr_0.8fr]">
          <article className="group relative min-h-[440px] overflow-hidden rounded-[28px] bg-slate-900 sm:min-h-[540px]">
            <div className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-[1.03]" style={{ backgroundImage: "url('https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1800&q=90')" }} />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07111f] via-[#07111f]/45 to-transparent" />
            <div className="absolute left-6 top-6 flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-md"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" /> Editor&apos;s spotlight</div>
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10">
              <div className="mb-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.18em] text-red-300"><span>World affairs</span><span className="h-px w-8 bg-red-400" /><span className="text-white/60">8 min read</span></div>
              <h1 className="max-w-3xl font-serif text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-6xl">A changing world needs a clearer view.</h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-white/75 sm:text-base">The stories, ideas and people shaping tomorrow — brought into focus with context that matters.</p>
              <a href="#latest" className="mt-7 inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-xs font-black text-slate-950 transition hover:bg-red-600 hover:text-white">Explore the latest <ArrowUpRight size={15} /></a>
            </div>
          </article>

          <aside className="flex flex-col">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-[10px] font-black uppercase tracking-[0.22em] text-red-600">The quick read</p>
              <span className="text-[10px] font-semibold text-slate-400">02 / 04</span>
            </div>
            <div className="flex-1 divide-y divide-slate-200 border-y border-slate-200">
              {[
                ["01", "Technology", "The ideas shaping the next era of intelligent tools", "4 min read"],
                ["02", "Business", "What a new generation of founders is doing differently", "6 min read"],
                ["03", "Culture", "Why the way we experience cities is changing", "5 min read"],
                ["04", "Science", "The discoveries opening new questions about our planet", "7 min read"],
              ].map(([number, category, title, time]) => (
                <a href="#latest" key={number} className="group grid grid-cols-[36px_1fr_20px] gap-3 py-5 transition hover:px-2">
                  <span className="pt-1 font-serif text-xl text-slate-300">{number}</span>
                  <span><span className="mb-2 block text-[9px] font-black uppercase tracking-[0.18em] text-red-600">{category}</span><span className="block font-serif text-[19px] font-bold leading-snug text-slate-900 transition group-hover:text-red-600">{title}</span><span className="mt-2 block text-[10px] text-slate-400">{time}</span></span>
                  <ArrowUpRight size={16} className="mt-1 text-slate-300 transition group-hover:text-red-600" />
                </a>
              ))}
            </div>
            <div className="mt-5 rounded-2xl bg-[#e9e9e4] p-5">
              <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-slate-500"><TrendingUp size={14} /> Trending now</div>
              <p className="mt-2 font-serif text-xl font-bold">The conversations worth following this week.</p>
              <a href="#trending" className="mt-3 inline-flex items-center gap-2 text-[11px] font-black text-red-600">See what&apos;s trending <ArrowRight size={13} /></a>
            </div>
          </aside>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-7 gap-y-3 px-5 py-4 sm:px-8">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-red-600">Explore topics</span>
          {topics.map((topic) => <a key={topic} href={`#${topic.toLowerCase()}`} className="text-xs font-bold text-slate-500 transition hover:text-red-600">{topic}</a>)}
          <a href="#latest" className="ml-auto hidden items-center gap-1 text-[10px] font-black uppercase tracking-wider text-slate-950 sm:flex">All topics <ArrowDownRight size={14} /></a>
        </div>
      </section>

      <section id="latest" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <SectionHeading eyebrow="Freshly reported" title="The latest stories" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {stories.map((story, index) => (
            <article id={index === 0 ? "technology" : index === 1 ? "business" : index === 2 ? "world" : "science"} key={story.title} className="group">
              <a href="#newsletter" className="relative mb-4 block aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200">
                <div className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-105" style={{ backgroundImage: `url('${story.image}')` }} />
                <span className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-slate-700 backdrop-blur transition hover:bg-red-600 hover:text-white"><Bookmark size={15} /></span>
              </a>
              <div className="mb-3 flex items-center justify-between gap-2"><span className={`rounded-full px-2.5 py-1 text-[9px] font-black tracking-[0.12em] ${story.tone}`}>{story.category}</span><span className="text-[10px] text-slate-400">{story.time}</span></div>
              <a href="#newsletter"><h3 className="font-serif text-[21px] font-bold leading-snug tracking-tight transition group-hover:text-red-600">{story.title}</h3></a>
              <p className="mt-3 text-xs leading-6 text-slate-500">{story.excerpt}</p>
              <div className="mt-4 flex items-center gap-2 text-[10px] font-semibold text-slate-400"><span className="grid h-6 w-6 place-items-center rounded-full bg-slate-200 text-[9px] text-slate-600">{story.author.split(" ").map((part) => part[0]).join("")}</span> {story.author} <span className="ml-auto"><Clock3 className="inline" size={12} /> 5 min</span></div>
            </article>
          ))}
        </div>
      </section>

      <section id="trending" className="bg-[#101827] py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div><p className="mb-2 text-[10px] font-black uppercase tracking-[0.22em] text-red-400">What readers are following</p><h2 className="font-serif text-3xl font-bold sm:text-4xl">The big conversations</h2></div>
            <span className="hidden items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/50 sm:flex"><Globe2 size={14} /> A wider perspective</span>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 md:grid-cols-3">
            {[
              ["01", "The future of work", "How technology and changing expectations are reshaping the workplace."],
              ["02", "A planet in transition", "The innovations and decisions influencing our shared environment."],
              ["03", "The new global economy", "The forces creating fresh opportunities across markets."],
            ].map(([n, title, description]) => <a href="#latest" key={n} className="group bg-[#162235] p-7 transition hover:bg-[#1d2d43] sm:p-9"><span className="font-serif text-4xl text-white/20">{n}</span><h3 className="mt-8 font-serif text-2xl font-bold transition group-hover:text-red-300">{title}</h3><p className="mt-3 text-xs leading-6 text-white/55">{description}</p><span className="mt-7 inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-red-300">Follow the story <ArrowUpRight size={13} /></span></a>)}
          </div>
        </div>
      </section>

      <section id="newsletter" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="relative overflow-hidden rounded-[28px] bg-[#e9e9e4] px-6 py-10 sm:px-12 sm:py-14">
          <div className="absolute -right-12 -top-24 h-72 w-72 rounded-full border-[42px] border-white/40" />
          <div className="relative grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <div className="max-w-xl"><p className="mb-3 text-[10px] font-black uppercase tracking-[0.22em] text-red-600">The ONEXNEWS briefing</p><h2 className="font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl">A sharper view, delivered.</h2><p className="mt-4 max-w-md text-sm leading-7 text-slate-600">Get a thoughtful selection of stories and perspectives in your inbox. No noise, just the news worth your time.</p></div>
            <form action="#" className="flex w-full max-w-md gap-2 rounded-full bg-white p-1.5 shadow-sm"><label className="sr-only" htmlFor="email">Email address</label><input id="email" name="email" type="email" placeholder="Your email address" className="min-w-0 flex-1 bg-transparent px-4 text-xs outline-none placeholder:text-slate-400" /><button type="submit" className="shrink-0 rounded-full bg-red-600 px-5 py-3 text-xs font-black text-white transition hover:bg-red-700">Join us <ArrowUpRight className="ml-1 inline" size={13} /></button></form>
          </div>
          <p className="relative mt-5 text-[10px] text-slate-500">By subscribing, you agree to receive editorial updates from ONEXNEWS.</p>
        </div>
      </section>

      <footer className="bg-[#0b1220] text-white">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-10 md:flex-row md:items-center">
            <a href="#" className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-red-600"><Zap size={19} fill="currentColor" /></span><span className="text-xl font-black tracking-[-0.07em]">ONEX<span className="text-red-500">NEWS</span></span></a>
            <nav className="flex flex-wrap gap-x-6 gap-y-3 text-[11px] font-semibold text-white/55">{["About", "Editorial policy", "Contact", "Privacy", "Terms"].map((item) => <a key={item} href="#top" className="transition hover:text-white">{item}</a>)}</nav>
          </div>
          <div className="flex flex-col justify-between gap-3 pt-6 text-[10px] text-white/35 sm:flex-row"><span>© 2026 ONEXNEWS. All rights reserved.</span><span className="flex items-center gap-2"><Globe2 size={12} /> Independent perspective. Clear reporting.</span></div>
        </div>
      </footer>
    </main>
  );
}
