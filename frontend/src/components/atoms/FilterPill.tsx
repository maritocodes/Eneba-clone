interface FilterPillProps {
  filterLabel: string;
  valueLabel: string;
  onRemove: () => void;
}

const FilterPill = ({
  filterLabel,
  valueLabel,
  onRemove,
}: FilterPillProps) => {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-black/40 cursor-default pl-3.5 pr-3 py-1 leading-5.5 text-sm text-white">
      <span>{filterLabel}:</span>
      <span className="text-white/80">{valueLabel}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${filterLabel}: ${valueLabel}`}
        className="ml-0.5 inline-flex items-center justify-center rounded text-white hover:text-action-hover transition-colors cursor-pointer px-1"
      >
        ✕
      </button>
    </span>
  );
};

export default FilterPill;