import React from "react";
import logoUrl from "../images/logo.png";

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
  const sizeMap = {
    sm: { box: 28, text: "text-sm" },
    md: { box: 36, text: "text-lg" },
    lg: { box: 48, text: "text-xl" },
    xl: { box: 64, text: "text-2xl" },
  };

  const { box } = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      {/* Precision Geometric Kufic Emblem "اقرأ" */}
      <img src={logoUrl} alt="" className="w-25" />

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <div
            className="flex items-center tracking-wider font-extrabold text-cyan-400 font-sans"
            style={{ letterSpacing: "0.12em" }}
          >
            <span className="text-cyan-400 font-bold">IQRA</span>
          </div>
          <span
            className={`text-[10px] uppercase font-semibold tracking-widest ${lightBackground ? "text-slate-600" : "text-slate-400"}`}
          >
            HR Portal
          </span>
        </div>
      )}
    </div>
  );
};
