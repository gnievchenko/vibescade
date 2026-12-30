import React from "react";

export const PageHeader: React.FC<{
  title: string;
  intro?: string;
  children?: React.ReactNode;
}> = ({ title, intro, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-5">
    <div className="max-w-2xl">
      <h1 className="heading text-[clamp(36px,5vw,56px)] text-sun">{title}</h1>
      {intro && <p className="mt-3 text-[17px] text-lilac">{intro}</p>}
    </div>
    {children}
  </div>
);
