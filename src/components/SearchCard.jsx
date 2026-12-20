import CityInput from './CityInput.jsx';

/** Search panel: From, To, Swap, Search, plus any extra content (e.g. departure time). */
export default function SearchCard({
  cities,
  fromText, toText, setFromText, setToText,
  setFrom, setTo,
  onSwap, onSearch, onLookupFrom, onLookupTo, loading, canSearch,
  theme, onToggleTheme,
  children,
}) {
  return (
    <div className="search-card panel">
      <div className="brand-row">
        <h1 className="brand">Route Planner</h1>
        <button
          className="theme-toggle"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label="Toggle light and dark theme"
        >
          {theme === 'dark' ? '☀️ Light' : '🌙 Dark'}
        </button>
      </div>

      <CityInput
        label="From"
        color="#16a34a"
        placeholder="e.g. Prayagraj"
        cities={cities}
        value={fromText}
        onChange={setFromText}
        onSelect={setFrom}
        onSubmit={onSearch}
        onLookup={onLookupFrom}
      />

      <button className="swap-btn" onClick={onSwap} aria-label="Swap from and to" title="Swap From and To">
        Swap
      </button>

      <CityInput
        label="To"
        color="#dc2626"
        placeholder="e.g. Shimla"
        cities={cities}
        value={toText}
        onChange={setToText}
        onSelect={setTo}
        onSubmit={onSearch}
        onLookup={onLookupTo}
      />

      {children}

      <button
        className="search-btn"
        disabled={!canSearch || loading}
        onClick={onSearch}
        title={canSearch ? 'Search routes (or press Enter)' : 'Pick both cities first'}
      >
        {loading ? <span className="spinner" /> : 'Search'}
      </button>
    </div>
  );
}
