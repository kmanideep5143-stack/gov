import React from "react";

interface CornerBracketFrameProps {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  onClick?: () => void;
  active?: boolean;
  bracketSize?: "sm" | "md";
}

/**
 * Architectural drafting frame with 10px L-shaped corner brackets (#4B4B56)
 * that smoothly expand 2px outward and brighten to #F2F2F5 on hover.
 */
export function CornerBracketFrame({
  children,
  className = "",
  innerClassName = "",
  onClick,
  active = false,
  bracketSize = "md",
}: CornerBracketFrameProps) {
  const sizeCls = bracketSize === "sm" ? "h-2 w-2" : "h-2.5 w-2.5";
  const colorCls = active
    ? "border-[#F2F2F5]"
    : "border-[#4B4B56] group-hover:border-[#F2F2F5]";

  const content = (
    <div
      className={`group relative rounded-none border transition-colors duration-200 ${
        active
          ? "border-[#35353E] bg-[#17171B]"
          : "border-[#25252B] bg-[#111114]/90 hover:border-[#35353E] hover:bg-[#17171B]"
      } ${className}`}
    >
      {/* Top-Left L Bracket */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-px -left-px ${sizeCls} border-t border-l transition-all duration-200 ease-out group-hover:-translate-x-[2px] group-hover:-translate-y-[2px] ${colorCls}`}
      />
      {/* Top-Right L Bracket */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-px -right-px ${sizeCls} border-t border-r transition-all duration-200 ease-out group-hover:translate-x-[2px] group-hover:-translate-y-[2px] ${colorCls}`}
      />
      {/* Bottom-Left L Bracket */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px -left-px ${sizeCls} border-b border-l transition-all duration-200 ease-out group-hover:-translate-x-[2px] group-hover:translate-y-[2px] ${colorCls}`}
      />
      {/* Bottom-Right L Bracket */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-px -right-px ${sizeCls} border-b border-r transition-all duration-200 ease-out group-hover:translate-x-[2px] group-hover:translate-y-[2px] ${colorCls}`}
      />

      <div className={innerClassName}>{children}</div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block w-full text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F2F2F5]/60"
      >
        {content}
      </button>
    );
  }

  return content;
}
