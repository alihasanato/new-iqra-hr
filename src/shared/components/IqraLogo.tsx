import React from "react";
import logoUrl from "../../images/logo.png";

interface IqraLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  lightBackground?: boolean;
}

export const IqraLogo: React.FC<IqraLogoProps> = ({
  className = "",
  size = "md",
  showWordmark = true,
  lightBackground = false,
}) => {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <img src={logoUrl} alt="" className="w-25" />
    </div>
  );
};
