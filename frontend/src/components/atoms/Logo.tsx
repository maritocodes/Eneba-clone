interface LogoProps {
  className?: string;
}

const Logo = ({ className = "w-38.75" }: LogoProps) => {
  return (
    <a
      href="/"
      title="Eneba"
      className="relative mr-5 z-2 transition-opacity duration-150 ease-in-out"
    >
      <img
        className={`h-auto ${className}`}
        src="/logoFull.svg"
        alt="logo"
      />
    </a>
  );
};

export default Logo;