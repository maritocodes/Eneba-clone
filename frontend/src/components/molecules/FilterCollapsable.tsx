import { type ReactNode, useState } from "react";
import Chevron from "../atoms/Chevron";

interface FilterCollapsableInterface {
  title: string;
  selected?: number;
  children: ReactNode;
}

const FilterCollapsable = ({
  title,
  selected = 0,
  children,
}: FilterCollapsableInterface) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className={`px-5 py-3 bg-main-bright ${isExpanded ? "pb-5" : ""}`}>
      <button
        className={`flex justify-between items-center ${isExpanded ? "mb-3" : "mb-0"} w-full`}
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        <span className="font-extrabold">{title}</span>
        <div className="inline-flex gap-2 items-center">
          {selected > 0 && (
            <span className="size-4.5 bg-action text-black rounded-full text-xs font-semibold items-center flex justify-center leading-0 relative">
              {selected}
            </span>
          )}

          <Chevron chevronUp={!isExpanded} />
        </div>
      </button>
      {isExpanded && children}
    </div>
  );
};

export default FilterCollapsable;