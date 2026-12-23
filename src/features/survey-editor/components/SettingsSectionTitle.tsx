import React from 'react';

/** Section heading for Settings cards. Slightly larger than field labels so only the title stands out. */
export const SettingsSectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-foreground">
    {children}
  </h2>
);
