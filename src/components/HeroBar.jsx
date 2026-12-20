/** Slim welcome bar across the top: app name, today's date, and the sound toggle. Styled with Tailwind. */
export default function HeroBar({ soundOn, onToggleSound }) {
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <header className="absolute inset-x-0 top-0 z-[1050] flex h-10 items-center justify-between border-b border-white/60 bg-white/55 px-5 text-navy shadow-[inset_0_1px_0_rgba(255,255,255,.7)] backdrop-blur-glass backdrop-saturate-150 dark:border-white/10 dark:bg-[#0a1120]/60 dark:text-slate-100">
      <div className="font-serif text-sm font-semibold tracking-wide">Travel Route Planner</div>
      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="hidden sm:inline">{today}</span>
        <button
          onClick={onToggleSound}
          title="Soft click and vibration on Search and Save"
          className={`rounded-full border px-3 py-1 text-xs font-medium transition duration-200 hover:-translate-y-px ${
            soundOn
              ? 'border-transparent bg-gradient-to-br from-navy to-navy-2 text-white shadow-md'
              : 'border-navy/10 bg-white/70 text-navy hover:border-gold dark:border-white/10 dark:bg-white/5 dark:text-slate-200'
          }`}
        >
          {soundOn ? '🔈 Sound on' : '🔇 Sound off'}
        </button>
      </div>
    </header>
  );
}
