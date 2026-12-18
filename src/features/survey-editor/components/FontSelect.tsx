import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const selected = resolveFontOption(value) ?? SURVEY_FONT_OPTIONS[0];

  useEffect(() => {
    ensureSurveyFontsLoaded(value, selected.stack);
  }, [value, selected.stack]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    // Focus search without scrolling the page into view.
    const frame = window.requestAnimationFrame(() => {
      searchRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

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

      <Popover open={open} onOpenChange={setOpen} modal={false}>
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            className={cn(
              'flex h-11 w-full items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/[0.08] pl-3 pr-4 text-left text-sm outline-none transition-colors',
              'hover:bg-muted/[0.14] focus-visible:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring/30',
            )}
            style={{ fontFamily: selected.stack }}
          >
            <span className="min-w-0 flex-1 truncate">{selected.label}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => {
            // Prevent Radix from scrolling the page when returning focus to the trigger.
            event.preventDefault();
            requestAnimationFrame(() => {
              const trigger = document.getElementById(id) as HTMLButtonElement | null;
              trigger?.focus({ preventScroll: true });
            });
          }}
          className="w-[var(--radix-popover-trigger-width)] rounded-xl border-border/70 p-0 shadow-[0_18px_50px_rgba(15,15,15,0.12)]"
        >
          <div className="border-b border-border/60 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={searchRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search fonts"
                aria-label={`${label} search`}
                className="h-9 rounded-lg border-border/60 bg-background pl-8 shadow-none"
                onKeyDown={(event) => event.stopPropagation()}
              />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto overscroll-contain p-1.5" role="listbox" aria-label={label}>
            {options.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">No fonts found</p>
            ) : (
              options.map((option) => {
                const isActive = option.stack === selected.stack;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      isActive ? 'bg-muted/60 text-foreground' : 'hover:bg-muted/40',
                    )}
                    style={{ fontFamily: option.stack }}
                    onClick={() => {
                      ensureSurveyFontsLoaded(option.stack);
                      onChange(option.stack);
                      setOpen(false);
                    }}
                  >
                    <span className="truncate">{option.label}</span>
                    {isActive ? <Check className="h-3.5 w-3.5 shrink-0 text-foreground" /> : null}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>

      <p className="truncate text-sm text-muted-foreground" style={{ fontFamily: selected.stack }}>
        Preview — {selected.label}
      </p>
    </div>
  );
};
