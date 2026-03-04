import React from "react";

type Tone =
  | "default"
  | "primary"
  | "link"
  | "success"
  | "warning"
  | "danger"
  | "dark"
  | "light";

type Size = "small" | "normal" | "medium" | "large";

export interface BadgeProps {
  text: string;
  tone?: Tone;
  size?: Size;
  rounded?: boolean;
  outlined?: boolean;
  title?: string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const toneClass: Record<Tone, string> = {
  default: "",
  primary: "is-primary",
  link: "is-link",
  success: "is-success",
  warning: "is-warning",
  danger: "is-danger",
  dark: "is-dark",
  light: "is-light",
};

const sizeClass: Record<Size, string> = {
  small: "is-small",
  normal: "",
  medium: "is-medium",
  large: "is-large",
};

export default function Badge({
  text,
  tone = "default",
  size = "normal",
  rounded = true,
  outlined = false,
  title,
  iconLeft,
  iconRight,
  onClick,
  className = "",
  style,
}: BadgeProps) {
  const asButton = typeof onClick === "function";
  const cls =
    [
      "tag",
      toneClass[tone],
      sizeClass[size],
      rounded ? "is-rounded" : "",
      outlined && tone !== "light" ? "is-light" : "",
      asButton ? "is-clickable" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

  const Wrapper: any = asButton ? "button" : "span";

  return (
    <Wrapper
      className={cls}
      style={{ ...(asButton ? { cursor: "pointer" } : {}), ...style }}
      onClick={onClick}
      title={title || text}
      aria-label={title || text}
    >
      {iconLeft && <span className="icon is-small" style={{ marginRight: 6 }}>{iconLeft}</span>}
      <span>{text}</span>
      {iconRight && <span className="icon is-small" style={{ marginLeft: 6 }}>{iconRight}</span>}
    </Wrapper>
  );
}
