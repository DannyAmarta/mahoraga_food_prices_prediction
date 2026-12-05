export default function CommoditySelect({ id = "commodity", labelId, value, options, onChange, disabled = false }) {
  const selected = options.find((option) => option.id === value);

  return (
    <details className={`commodity-select relative mt-2 ${disabled ? "is-disabled" : ""}`}>
      <summary
        id={id}
        aria-labelledby={`${labelId} ${id}-value`}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onClick={(event) => disabled && event.preventDefault()}
        className="commodity-select-trigger flex w-full cursor-pointer items-center justify-between gap-4 border-b py-2 text-left outline-none transition-colors"
      >
        <span className="min-w-0">
          <span id={`${id}-value`} className="block truncate font-editorial text-xl text-ink">{selected?.name || "Pilih komoditas"}</span>
          {selected?.model && <span className="commodity-select-model mt-1 block text-[9px] uppercase tracking-[.14em] text-ink/45">Model Joblib · {selected.model}</span>}
        </span>
        <span aria-hidden="true" className="commodity-select-chevron shrink-0 text-sm text-forest">⌄</span>
      </summary>

      {!disabled && <div className="commodity-select-menu" role="listbox" aria-labelledby={labelId}>
        <div className="commodity-select-menu-label">Pilih komoditas</div>
        {options.map((option, index) => {
          const isSelected = option.id === value;
          return <button
            key={option.id}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={`commodity-select-option ${isSelected ? "is-selected" : ""}`}
            onClick={(event) => {
              onChange(option.id);
              event.currentTarget.closest("details")?.removeAttribute("open");
            }}
          >
            <span className="commodity-select-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-editorial text-base leading-tight">{option.name}</span>
              {option.model && <span className="mt-1 block text-[8px] uppercase tracking-[.13em] opacity-60">{option.model}</span>}
            </span>
            <span aria-hidden="true" className="commodity-select-check">{isSelected ? "✓" : ""}</span>
          </button>;
        })}
      </div>}
    </details>
  );
}
