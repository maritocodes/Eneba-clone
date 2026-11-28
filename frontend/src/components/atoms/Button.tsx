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
  className = "flex justify-center items-center",
  children,
  ...props
}: ButtonInterface) => {
  const styles =
    variant === "secondary"
      ? "text-white border border-white"
      : "text-black bg-action hover:bg-action-hover px-2.5 min-h-[35px]";

  const combinedClassName = `${styles} ${className}`.trim();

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