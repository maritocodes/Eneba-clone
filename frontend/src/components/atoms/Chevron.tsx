interface ChevronProps {
  chevronUp?: boolean;
  className?: string;
}

const Chevron = ({ chevronUp = false, className = "" }: ChevronProps) => {
  const leftBarTransform = chevronUp
    ? "translate(2px, 1px) rotate(45deg)"
    : "translate(2px, -1px) rotate(-45deg)";

  const rightBarTransform = chevronUp
    ? "translate(-2px, 1px) rotate(-45deg)"
    : "translate(-2px, -1px) rotate(45deg)";

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center w-8 h-8 before:content-[''] before:w-2.5 before:h-0.5 before:bg-current before:rounded-full before:transition-transform before:duration-200 after:content-[''] after:w-2.5 after:h-0.5 after:bg-current after:rounded-full after:transition-transform after:duration-200 ${className}`}
      style={
        {
          "--chevron-left": leftBarTransform,
          "--chevron-right": rightBarTransform,
        } as React.CSSProperties
      }
    >
      <style>{`
        .relative.inline-flex::before { transform: var(--chevron-left); }
        .relative.inline-flex::after { transform: var(--chevron-right); }
      `}</style>
    </span>
  );
};

export default Chevron;