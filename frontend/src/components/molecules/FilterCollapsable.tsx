import { type ReactNode, useState } from "react";
import Chevron from "../atoms/Chevron";

interface FilterCollapsableInterface {
  title: string;
  children: ReactNode;
}

const FilterCollapsable = (props: FilterCollapsableInterface) => {
  const [isExpanded, setIsExpanded] = useState(true);

  return (
    <div className="p-4 bg-main-bright">
      <button
        className="flex justify-between items-center mb-3 w-full"
        type="button"
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded((expanded) => !expanded)}
      >
        <span className="font-extrabold">{props.title}</span>
        <Chevron chevronUp={!isExpanded} />
      </button>
      {isExpanded && props.children}
    </div>
  );
};

export default FilterCollapsable;
