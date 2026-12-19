import { Tag, RotateCcw } from 'lucide-react';

export default function TagFilterBar({ tags, activeTag, onSelectTag, totalCount, filteredCount, hasFilters, onClearFilters }) {
  if (tags.length === 0 && !hasFilters) return null;

  return (
    <section className="filter-bar no-print" aria-label="Filter notes by tag">
      <div className="filter-chips">
        <span className="filter-label">
          <Tag size={14} aria-hidden="true" />
          Tags
        </span>

        <button
          type="button"
          className={`tag-chip ${!activeTag ? 'is-active' : ''}`}
          onClick={() => onSelectTag('')}
          aria-pressed={!activeTag}
        >
          All
          <span className="chip-count">{totalCount}</span>
        </button>

        {tags.map(({ name, count }) => {
          const isActive = activeTag === name;
          return (
            <button
              key={name}
              type="button"
              className={`tag-chip ${isActive ? 'is-active' : ''}`}
              onClick={() => onSelectTag(isActive ? '' : name)}
              aria-pressed={isActive}
            >
              #{name}
              <span className="chip-count">{count}</span>
            </button>
          );
        })}
      </div>

      {hasFilters && (
        <div className="filter-summary">
          <span>
            Showing <strong>{filteredCount}</strong> of {totalCount}
          </span>
          <button type="button" className="btn-link" onClick={onClearFilters}>
            <RotateCcw size={13} aria-hidden="true" />
            Clear
          </button>
        </div>
      )}
    </section>
  );
}
