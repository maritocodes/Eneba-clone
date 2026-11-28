import { PLATFORM_META, type Platform } from "../../constants/platforms";

interface ProductCardPlatformProps {
  platform: Platform | (string & {});
}

const ProductCardPlatform = ({ platform }: ProductCardPlatformProps) => {
  const meta = PLATFORM_META[platform as Platform] ?? {
    label: platform,
    icon: "",
  };

  return (
    <div className="flex items-center justify-center gap-1.25 h-5.5 w-full backdrop-blur-[5px] bg-[rgba(0,0,0,0.55)]">
      {meta.icon && (
        <img
          src={meta.icon}
          alt={meta.label}
          className="h-3.5 w-3.5 object-contain"
        />
      )}
      <span className="text-[1.1rem] font-bold">{meta.label}</span>
    </div>
  );
};

export default ProductCardPlatform;