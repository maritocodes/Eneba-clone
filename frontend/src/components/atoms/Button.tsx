import React from "react";
import { Link } from "react-router-dom";

type ButtonVariant = "primary" | "secondary";

interface BaseButtonProps {
  variant?: ButtonVariant;
  className?: string;
  children?: React.ReactNode;
}

type ButtonAsButton = BaseButtonProps &
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonAsAnchor = BaseButtonProps &
  React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
  };

type ButtonInterface = ButtonAsButton | ButtonAsAnchor;

const Button = ({
  variant = "primary",
  className = "",
  children,
  ...props
}: ButtonInterface) => {
  const styles =
    variant === "secondary"
      ? "text-white border hover:bg-[rgba(0,0,0,0.25)] hover:border-action border-white"
      : "text-black bg-action hover:bg-action-hover px-2.5";

  const combinedClassName = `${styles} ${className}  hover:cursor-pointer flex justify-center items-center text-sm font-extrabold  min-h-[35px]`.trim();

  if (typeof props.href === "string") {
    const { href, ...anchorProps } =
      props as React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

    if (href.startsWith("/")) {
      return (
        <Link to={href} className={combinedClassName} {...anchorProps}>
          {children}
        </Link>
      );
    }

    return (
      <a href={href} className={combinedClassName} {...anchorProps}>
        {children}
      </a>
    );
  }

  const buttonProps = props as React.ButtonHTMLAttributes<HTMLButtonElement>;
  return (
    <button
      type={buttonProps.type ?? "button"}
      className={combinedClassName}
      {...buttonProps}
    >
      {children}
    </button>
  );
};

export default Button;