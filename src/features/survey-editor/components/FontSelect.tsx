import React, { useMemo, useState } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import {
  ensureSurveyFontsLoaded,
  resolveFontOption,
  SURVEY_FONT_OPTIONS,
} from '@/features/survey-editor/lib/survey-fonts';

interface FontSelectProps {
  id: string;
  label: string;
  value?: string;
  onChange: (stack: string) => void;
}

export const FontSelect: React.FC<FontSelectProps> = ({ id, label, value, onChange }) => {
  const [query, setQuery] = useState('');
  const selected = resolveFontOption(value) ?? SURVEY_FONT_OPTIONS[0];

  React.useEffect(() => {
    ensureSurveyFontsLoaded(value, selected.stack);
  }, [value, selected.stack]);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SURVEY_FONT_OPTIONS;
    return SURVEY_FONT_OPTIONS.filter((option) => option.label.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {label}
      </Label>
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search fonts"
        className="h-9 rounded-xl border-border/70 bg-muted/[0.08]"
        aria-label={`${label} search`}
      />
      <select
        id={id}
        value={selected.stack}
        onChange={(event) => {
          const next = event.target.value;
          ensureSurveyFontsLoaded(next);
          onChange(next);
        }}
        className="flex h-11 w-full rounded-xl border border-border/70 bg-muted/[0.08] px-3 text-sm outline-none focus:border-foreground/25"
        style={{ fontFamily: selected.stack }}
      >
        {options.map((option) => (
          <option key={option.id} value={option.stack} style={{ fontFamily: option.stack }}>
            {option.label}
          </option>
        ))}
      </select>
      <p className={cn('truncate text-sm text-muted-foreground')} style={{ fontFamily: selected.stack }}>
        Preview — {selected.label}
      </p>
    </div>
  );
};
