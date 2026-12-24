import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ClipboardList,
  Copy,
  EyeOff,
  GitBranch,
  Trash2,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { parseCharacterLimit } from '@/features/survey-editor/lib/character-limits';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Question, QuestionBlockType } from '@/types/survey';
import {
  EDITOR_BLOCKS,
  getQuestionBlockLabel,
  getNormalizedBlockType,
  getTurnIntoCategories,
  getTurnIntoGroup,
  getTurnIntoTargets,
  isContentBlock,
  convertQuestionToBlock,
} from '@/features/survey-editor/lib/editor-blocks';
import {
  getQuestionSettingsPortalProps,
  isQuestionSettingsOwnedTarget,
} from '@/features/survey-editor/lib/question-settings-popover';
interface QuestionSettingsPopoverProps {
  question: Question;
  questions: Question[];
  anchorRect: DOMRect;
  onQuestionChange: (updated: Question) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onBulkInsert: () => void;
  /** Move the block one position up / down. Omitted or `false` entries disable the action. */
  onMoveUp?: (() => void) | false;
  onMoveDown?: (() => void) | false;
  onOpenLogic: () => void;
  onClose: () => void;
}

// ── Settings row helpers ─────────────────────────────────────────────────────

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
}> = ({ label, checked, onCheckedChange }) => (
  <div className="flex items-center justify-between px-4 py-2.5">
    <span className="text-sm text-foreground/80">{label}</span>
    <Switch checked={checked} onCheckedChange={onCheckedChange} aria-label={label} />
  </div>
);

const NumberRow: React.FC<{
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}> = ({ label, value, onChange, min, max, step = 1 }) => (
  <div className="flex items-center justify-between px-4 py-2">
    <span className="text-sm text-foreground/80">{label}</span>
    <Input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
      onClick={(e) => e.stopPropagation()}
      className="h-8 w-20 rounded-xl border-border/70 bg-muted/15 text-center text-xs shadow-none focus-visible:ring-1"
    />
  </div>
);

/** Number input where an empty box means "no limit" (so 0 stays a valid limit). */
const OptionalNumberRow: React.FC<{
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  min?: number;
  testId?: string;
}> = ({ label, value, onChange, min, testId }) => (
  <div className="flex items-center justify-between px-4 py-2">
    <span className="text-sm text-foreground/80">{label}</span>
    <Input
      type="number"
      value={value ?? ''}
      min={min}
      placeholder="None"
      data-testid={testId}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') {
          onChange(undefined);
          return;
        }
        const parsed = Number(raw);
        onChange(Number.isFinite(parsed) ? parsed : undefined);
      }}
      onClick={(e) => e.stopPropagation()}
      className="h-8 w-20 rounded-xl border-border/70 bg-muted/15 text-center text-xs shadow-none focus-visible:ring-1"
    />
  </div>
);

const CharacterLimitRow: React.FC<{
  label: string;
  kind: 'min' | 'max';
  value: number | undefined;
  other: number | undefined;
  testId: string;
  onChange: (v: number | undefined) => void;
}> = ({ label, kind, value, other, testId, onChange }) => {
  const [draft, setDraft] = useState(value === undefined ? '' : String(value));
  const [error, setError] = useState<string | null>(null);

  // Follow the stored value when it changes from outside (another question selected, undo, etc.).
  useEffect(() => {
    setDraft(value === undefined ? '' : String(value));
    setError(null);
  }, [value]);

  const handleChange = (raw: string) => {
    setDraft(raw);
    const result = parseCharacterLimit(raw, kind, other);
    if (result.error) {
      setError(result.error);
      return;
    }
    setError(null);
    onChange(result.value);
  };

  return (
    <div className="px-4 py-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-foreground/80">{label}</span>
        <Input
          type="text"
          inputMode="numeric"
          value={draft}
          placeholder="None"
          data-testid={testId}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          onChange={(e) => handleChange(e.target.value)}
          onBlur={() => {
            // Leaving the box with an invalid entry puts back the last valid value instead of keeping a wrong one.
            if (error) {
              setDraft(value === undefined ? '' : String(value));
              setError(null);
            }
          }}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            'h-8 w-20 rounded-xl border-border/70 bg-muted/15 text-center text-xs shadow-none focus-visible:ring-1',
            error && 'border-red-500 focus-visible:ring-red-500',
          )}
        />
      </div>
      {error && (
        <p role="alert" data-testid={`${testId}-error`} className="mt-1 text-right text-[11px] text-red-500">
          {error}
        </p>
      )}
    </div>
  );
};

const TextRow: React.FC<{
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}> = ({ label, value, placeholder, onChange }) => (
  <div className="flex items-center justify-between gap-3 px-4 py-2">
    <span className="text-sm text-foreground/80">{label}</span>
    <Input
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      className="h-8 w-36 rounded-xl border-border/70 bg-muted/15 text-xs shadow-none focus-visible:ring-1"
    />
  </div>
);

const SelectRow: React.FC<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onValueChange: (v: string) => void;
}> = ({ label, value, options, onValueChange }) => (
  <div className="flex items-center justify-between px-4 py-2">
    <span className="text-sm text-foreground/80">{label}</span>
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className="h-8 w-28 rounded-xl border-border/70 bg-muted/15 text-xs shadow-none focus:ring-1">
        <SelectValue />
      </SelectTrigger>
      <SelectContent
        {...getQuestionSettingsPortalProps()}
        className="z-[300] rounded-[18px] border-border/70 p-1"
      >
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="rounded-xl text-xs">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  </div>
);

// ── Dynamic settings per block type ─────────────────────────────────────────

const SettingsSection: React.FC<{
  question: Question;
  blockType: QuestionBlockType;
  onChange: (patch: Partial<Question>) => void;
}> = ({ question, blockType, onChange }) => {
  const supportsBadge = blockType === 'multipleChoice';
  const isLinearScale = blockType === 'linearScale';
  const isNps = blockType === 'nps';
  const supportsOptionRandomization = ['multipleChoice', 'dropdown', 'checkboxes', 'multiSelect', 'ranking', 'matrix'].includes(blockType);
  const supportsOrderRandomization = true;
  const npsFollowUp = question.npsFollowUp ?? {};
  const supportsTextLimits = ['shortText', 'longText', 'email', 'phoneNumber', 'link'].includes(blockType);
  const supportsNumberLimits = blockType === 'number';

  return (
    <div className="py-1">
      <ToggleRow
        label="Required"
        checked={question.isRequired}
        onCheckedChange={(v) => onChange({ isRequired: v })}
      />

      {supportsTextLimits && (
        <>
          <CharacterLimitRow
            label="Min characters"
            kind="min"
            value={question.minLength}
            other={question.maxLength}
            testId="validation-min-length"
            onChange={(v) => onChange({ minLength: v })}
          />
          <CharacterLimitRow
            label="Max characters"
            kind="max"
            value={question.maxLength}
            other={question.minLength}
            testId="validation-max-length"
            onChange={(v) => onChange({ maxLength: v })}
          />
        </>
      )}

      {(blockType === 'date' || blockType === 'dateRange') && (
        <>
          <label className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
            <span>Earliest date</span>
            <input
              type="date"
              value={question.minDate ?? ''}
              data-testid="validation-min-date"
              onChange={(event) => onChange({ minDate: event.target.value || undefined })}
              className="h-8 rounded-lg border border-border/70 bg-background px-2"
            />
          </label>
          <label className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
            <span>Latest date</span>
            <input
              type="date"
              value={question.maxDate ?? ''}
              data-testid="validation-max-date"
              onChange={(event) => onChange({ maxDate: event.target.value || undefined })}
              className="h-8 rounded-lg border border-border/70 bg-background px-2"
            />
          </label>
        </>
      )}

      {blockType === 'time' && (
        <>
          <label className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
            <span>Earliest time</span>
            <input
              type="time"
              value={question.minTime ?? ''}
              data-testid="validation-min-time"
              onChange={(event) => onChange({ minTime: event.target.value || undefined })}
              className="h-8 rounded-lg border border-border/70 bg-background px-2"
            />
          </label>
          <label className="flex items-center justify-between gap-3 px-4 py-2 text-xs">
            <span>Latest time</span>
            <input
              type="time"
              value={question.maxTime ?? ''}
              data-testid="validation-max-time"
              onChange={(event) => onChange({ maxTime: event.target.value || undefined })}
              className="h-8 rounded-lg border border-border/70 bg-background px-2"
            />
          </label>
        </>
      )}

      {supportsNumberLimits && (
        <>
          <OptionalNumberRow
            label="Min value"
            value={question.minValue}
            testId="validation-min-value"
            onChange={(v) => onChange({ minValue: v })}
          />
          <OptionalNumberRow
            label="Max value"
            value={question.maxValue}
            testId="validation-max-value"
            onChange={(v) => onChange({ maxValue: v })}
          />
        </>
      )}

      {supportsBadge && (
        <SelectRow
          label="Badge"
          value={question.badgeType ?? 'letters'}
          options={[
            { value: 'off', label: 'Off' },
            { value: 'letters', label: 'Letters' },
            { value: 'numbers', label: 'Numbers' },
          ]}
          onValueChange={(v) => onChange({ badgeType: v as Question['badgeType'] })}
        />
      )}

      {isNps && (
        <>
          <TextRow
            label="Left label"
            value={question.scaleLeftLabel || ''}
            placeholder="Not at all likely"
            onChange={(value) => onChange({ scaleLeftLabel: value })}
          />
          <TextRow
            label="Right label"
            value={question.scaleRightLabel || ''}
            placeholder="Extremely likely"
            onChange={(value) => onChange({ scaleRightLabel: value })}
          />
          <ToggleRow
            label="Ask why (follow-up)"
            checked={npsFollowUp.enabled === true}
            onCheckedChange={(v) => onChange({ npsFollowUp: { ...npsFollowUp, enabled: v } })}
          />
          {npsFollowUp.enabled === true && (
            <>
              <ToggleRow
                label="Follow-up required"
                checked={npsFollowUp.required === true}
                onCheckedChange={(v) => onChange({ npsFollowUp: { ...npsFollowUp, required: v } })}
              />
              <TextRow
                label="Promoters (9–10)"
                value={npsFollowUp.promoterPrompt || ''}
                placeholder="What did we do well?"
                onChange={(value) => onChange({ npsFollowUp: { ...npsFollowUp, promoterPrompt: value } })}
              />
              <TextRow
                label="Passives (7–8)"
                value={npsFollowUp.passivePrompt || ''}
                placeholder="What could we do better?"
                onChange={(value) => onChange({ npsFollowUp: { ...npsFollowUp, passivePrompt: value } })}
              />
              <TextRow
                label="Detractors (0–6)"
                value={npsFollowUp.detractorPrompt || ''}
                placeholder="What went wrong?"
                onChange={(value) => onChange({ npsFollowUp: { ...npsFollowUp, detractorPrompt: value } })}
              />
            </>
          )}
        </>
      )}

      {supportsOptionRandomization && (
        <div data-testid="randomize-options-setting">
          <ToggleRow
            label={blockType === 'matrix' ? 'Randomize rows' : 'Randomize options'}
            checked={question.randomizeOptions === true}
            onCheckedChange={(v) => onChange({ randomizeOptions: v })}
          />
          {question.randomizeOptions === true && (
            <p className="px-4 pb-2 text-[11px] text-muted-foreground/70">
              Each respondent sees a different order. Use “Keep position” on an option (for example
              “Other”) to pin it.
            </p>
          )}
        </div>
      )}

      {supportsOrderRandomization && (
        <div data-testid="randomize-order-setting">
          <ToggleRow
            label="Shuffle order"
            checked={Boolean(question.randomizationGroup)}
            // Turning it on shuffles with the other shuffled questions on this page; a group chosen earlier
            // (A / B / C) is kept as it is until the toggle is switched off.
            onCheckedChange={(v) => onChange({ randomizationGroup: v ? (question.randomizationGroup || 'page') : undefined })}
          />
          {question.randomizationGroup && (
            <p className="px-4 pb-2 text-[11px] text-muted-foreground/70">
              Questions on the same page with Shuffle order on swap places for each respondent
              {question.randomizationGroup !== 'page' ? ` (group ${question.randomizationGroup})` : ''}. Headings and other
              questions stay where they are.
            </p>
          )}
        </div>
      )}

      {isLinearScale && (
        <>
          <TextRow
            label="Left label"
            value={question.scaleLeftLabel || ''}
            placeholder="Low"
            onChange={(value) => onChange({ scaleLeftLabel: value })}
          />
          <TextRow
            label="Center label"
            value={question.scaleCenterLabel || ''}
            placeholder="Neutral"
            onChange={(value) => onChange({ scaleCenterLabel: value })}
          />
          <TextRow
            label="Right label"
            value={question.scaleRightLabel || ''}
            placeholder="High"
            onChange={(value) => onChange({ scaleRightLabel: value })}
          />
        </>
      )}
    </div>
  );
};

const FieldGroup: React.FC<{
  label: string;
  hint?: string;
  children: React.ReactNode;
}> = ({ label, hint, children }) => (
  <div className="space-y-2 px-4 py-2.5">
    <div className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{label}</div>
    {children}
    {hint && <p className="text-[11px] text-muted-foreground/60">{hint}</p>}
  </div>
);

const SystemSettingsSection: React.FC<{
  question: Question;
  onChange: (patch: Partial<Question>) => void;
}> = ({ question, onChange }) => {
  if (question.type === 'hiddenField') {
    return (
      <div className="py-1">
        <FieldGroup
          label="Field key"
          hint={`Used in URL: ?${question.fieldKey || 'field_key'}=value`}
        >
          <Input
            value={question.fieldKey || ''}
            onChange={(e) => onChange({ fieldKey: e.target.value })}
            onClick={(e) => e.stopPropagation()}
            placeholder="utm_source"
            className="h-10 rounded-2xl border-border/70 bg-muted/15 shadow-none focus-visible:ring-1"
          />
        </FieldGroup>
        <FieldGroup
          label="Default value"
          hint="Used when the URL parameter is absent"
        >
          <Input
            value={question.fieldDefaultValue || ''}
            onChange={(e) => onChange({ fieldDefaultValue: e.target.value })}
            onClick={(e) => e.stopPropagation()}
            placeholder="(empty)"
            className="h-10 rounded-2xl border-border/70 bg-muted/15 shadow-none focus-visible:ring-1"
          />
        </FieldGroup>
      </div>
    );
  }

  return (
    <div className="py-1">
      <FieldGroup label="Field name">
        <Input
          value={question.fieldName || ''}
          onChange={(e) => onChange({ fieldName: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          placeholder="score"
          className="h-10 rounded-2xl border-border/70 bg-muted/15 shadow-none focus-visible:ring-1"
        />
      </FieldGroup>
      <FieldGroup label="Type">
        <Select
          value={question.fieldValueType || 'number'}
          onValueChange={(value) => {
            const fieldValueType = value as 'number' | 'text';
            onChange({
              fieldValueType,
              fieldInitialValue: fieldValueType === 'number' ? 0 : '',
            });
          }}
        >
          <SelectTrigger className="h-10 rounded-2xl border-border/70 bg-muted/15 shadow-none focus:ring-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent
            {...getQuestionSettingsPortalProps()}
            className="z-[300] rounded-[18px] border-border/70 p-1"
          >
            <SelectItem value="number" className="rounded-xl text-sm">Number</SelectItem>
            <SelectItem value="text" className="rounded-xl text-sm">Text</SelectItem>
          </SelectContent>
        </Select>
      </FieldGroup>
      <FieldGroup label="Initial value" hint="Starting value before any logic runs">
        <Input
          type={question.fieldValueType === 'number' ? 'number' : 'text'}
          value={String(question.fieldInitialValue ?? (question.fieldValueType === 'number' ? 0 : ''))}
          onChange={(e) =>
            onChange({
              fieldInitialValue:
                question.fieldValueType === 'number'
                  ? (parseFloat(e.target.value) || 0)
                  : e.target.value,
            })
          }
          onClick={(e) => e.stopPropagation()}
          placeholder={question.fieldValueType === 'number' ? '0' : ''}
          className="h-10 rounded-2xl border-border/70 bg-muted/15 shadow-none focus-visible:ring-1"
        />
      </FieldGroup>
    </div>
  );
};

// ── Main component ───────────────────────────────────────────────────────────

export const QuestionSettingsPopover: React.FC<QuestionSettingsPopoverProps> = ({
  question,
  questions,
  anchorRect,
  onQuestionChange,
  onDelete,
  onDuplicate,
  onBulkInsert,
  onMoveUp,
  onMoveDown,
  onOpenLogic,
  onClose,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const blockType = getNormalizedBlockType(question);
  const isContent = isContentBlock(question);
  const isSystem = question.type === 'hiddenField' || question.type === 'calculatedField';
  const turnIntoGroup = getTurnIntoGroup(blockType);
  const turnIntoTargets = getTurnIntoTargets(turnIntoGroup);
  const turnIntoCategories = getTurnIntoCategories(turnIntoGroup);
  const isChoiceBlock = ['multipleChoice', 'dropdown', 'checkboxes', 'multiSelect', 'ranking', 'matrix'].includes(blockType);
  const title = question.text?.trim() || (isSystem ? getQuestionBlockLabel(question) : 'Untitled question');

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!isQuestionSettingsOwnedTarget(ref.current, e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  // Position: to the left of anchor, clamped inside viewport
  const popoverWidth = 284;
  const gap = 10;
  let left = anchorRect.left - popoverWidth - gap;
  if (left < 8) left = anchorRect.right + gap;
  if (left + popoverWidth > window.innerWidth - 8) left = window.innerWidth - popoverWidth - 8;
  // The panel is as tall as its settings (a text question has more rows than a divider), so measure it and keep the
  // whole panel inside the viewport; when the viewport is shorter than the panel it scrolls instead of being cut off.
  const [panelHeight, setPanelHeight] = useState(520);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setPanelHeight(el.offsetHeight);
    // Block-specific settings (hidden/calculated fields, option lists, ...) change the height after mount, so keep
    // observing it instead of relying on a fixed list of dependencies.
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => setPanelHeight(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const top = Math.max(8, Math.min(anchorRect.top, window.innerHeight - panelHeight - 8));

  const update = (patch: Partial<Question>) => onQuestionChange({ ...question, ...patch });

  const handleBlockTypeChange = (nextType: QuestionBlockType) => {
    onQuestionChange(convertQuestionToBlock(question, nextType));
  };

  const ActionRow: React.FC<{
    icon: React.ReactNode;
    label: string;
    kbd?: string;
    onClick: (e: React.MouseEvent) => void;
    destructive?: boolean;
    disabled?: boolean;
  }> = ({ icon, label, kbd, onClick, destructive, disabled }) => (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onClick(e); }}
      className={cn(
        'flex w-full items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-muted/40 disabled:pointer-events-none disabled:opacity-40',
        destructive && 'hover:text-destructive',
      )}
    >
      <div className="flex items-center gap-3">
        <span className="text-muted-foreground">{icon}</span>
        <span>{label}</span>
      </div>
      {kbd && <kbd className="text-[10px] text-muted-foreground/50">{kbd}</kbd>}
    </button>
  );

  const moveRows = (onMoveUp !== undefined || onMoveDown !== undefined) ? (
    <>
      <ActionRow
        icon={<ArrowUp className="h-4 w-4" />}
        label="Move up"
        kbd="Alt ↑"
        disabled={!onMoveUp}
        onClick={() => onMoveUp && onMoveUp()}
      />
      <ActionRow
        icon={<ArrowDown className="h-4 w-4" />}
        label="Move down"
        kbd="Alt ↓"
        disabled={!onMoveDown}
        onClick={() => onMoveDown && onMoveDown()}
      />
    </>
  ) : null;

  return (
    <div
      ref={ref}
      onClick={(e) => e.stopPropagation()}
      style={{ position: 'fixed', top, left, width: popoverWidth, zIndex: 200, maxHeight: 'calc(100vh - 16px)' }}
      className="overflow-y-auto overflow-x-hidden rounded-[22px] border border-border/60 bg-background/98 shadow-[0_20px_80px_rgba(0,0,0,0.14)] backdrop-blur-xl"
    >
      {isContent ? (
        /* ── Compact mode ── */
        <div className="py-1">
          <ActionRow icon={<Trash2 className="h-4 w-4" />} label="Delete" kbd="Del" onClick={onDelete} destructive />
          <ActionRow icon={<Copy className="h-4 w-4" />} label="Duplicate" kbd="⌘D" onClick={onDuplicate} />
          {moveRows}
          <ActionRow
            icon={<EyeOff className="h-4 w-4" />}
            label={question.isVisible === false ? 'Show block' : 'Hide block'}
            kbd="⌘⇧H"
            onClick={() => update({ isVisible: question.isVisible === false ? true : false })}
          />
          {turnIntoTargets.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-muted/40"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-3">
                    <ArrowLeftRight className="h-4 w-4 text-muted-foreground" />
                    <span>Turn into</span>
                  </div>
                  <span className="text-xs text-muted-foreground/60">{getQuestionBlockLabel(question)} ∨</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                {...getQuestionSettingsPortalProps()}
                side="right"
                className="z-[300] rounded-[18px] border-border/70 p-1.5 min-w-[220px] max-h-[70vh] overflow-y-auto"
              >
                {turnIntoCategories.map((category, categoryIndex) => (
                  <React.Fragment key={category.id}>
                    {categoryIndex > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuLabel className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
                      {category.label}
                    </DropdownMenuLabel>
                    {category.targets.map((target) => {
                      const def = EDITOR_BLOCKS.find((b) => b.id === target);
                      return (
                        <DropdownMenuItem
                          key={target}
                          onClick={() => handleBlockTypeChange(target)}
                          className="rounded-xl text-sm"
                        >
                          {def?.label ?? target}
                          {target === blockType && <span className="ml-auto text-primary">✓</span>}
                        </DropdownMenuItem>
                      );
                    })}
                  </React.Fragment>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      ) : (
        /* ── Full mode ── */
        <>
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-border/50 px-4 py-3">
            <div className="rounded-full border border-border/60 bg-muted/20 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {getQuestionBlockLabel(question)}
            </div>
            <div className="flex-1 truncate text-sm font-semibold text-foreground/80">
              {title.substring(0, 40)}
              {title.length > 40 ? '…' : ''}
            </div>
          </div>

          {/* Settings */}
          {isSystem ? (
            <SystemSettingsSection question={question} onChange={update} />
          ) : (
            <SettingsSection
              question={question}
              blockType={blockType}
              onChange={update}
            />
          )}

          <Separator className="mx-4 my-1 bg-border/40" />

          {/* Actions */}
          <div className="py-1">
            <ActionRow icon={<Trash2 className="h-4 w-4" />} label="Delete" kbd="Del" onClick={onDelete} destructive />
            <ActionRow icon={<Copy className="h-4 w-4" />} label="Duplicate" kbd="⌘D" onClick={onDuplicate} />
          {moveRows}
            <ActionRow
              icon={<EyeOff className="h-4 w-4" />}
              label={question.isVisible === false ? 'Show block' : 'Hide block'}
              kbd="⌘⇧H"
              onClick={() => update({ isVisible: question.isVisible === false ? true : false })}
            />
            {!isSystem && (
              <ActionRow
                icon={<GitBranch className="h-4 w-4" />}
                label="Conditional logic"
                kbd="⌘⇧L"
                onClick={onOpenLogic}
              />
            )}
            {!isSystem && isChoiceBlock && (
              <ActionRow
                icon={<ClipboardList className="h-4 w-4" />}
                label={blockType === 'matrix' ? 'Bulk insert rows / columns' : blockType === 'ranking' ? 'Bulk insert items' : 'Bulk insert options'}
                kbd="⌘⇧O"
                onClick={onBulkInsert}
              />
            )}

            {turnIntoTargets.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm transition-colors hover:bg-muted/40"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3">
                      <ArrowLeftRight className="h-4 w-4 text-muted-foreground" />
                      <span>Turn into</span>
                    </div>
                    <span className="text-xs text-muted-foreground/60">{getQuestionBlockLabel(question)} ∨</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  {...getQuestionSettingsPortalProps()}
                  side="right"
                  className="z-[300] rounded-[18px] border-border/70 p-1.5 min-w-[220px] max-h-[70vh] overflow-y-auto"
                >
                  {turnIntoCategories.map((category, categoryIndex) => (
                    <React.Fragment key={category.id}>
                      {categoryIndex > 0 && <DropdownMenuSeparator />}
                      <DropdownMenuLabel className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
                        {category.label}
                      </DropdownMenuLabel>
                      {category.targets.map((target) => {
                        const def = EDITOR_BLOCKS.find((b) => b.id === target);
                        return (
                          <DropdownMenuItem
                            key={target}
                            onClick={() => handleBlockTypeChange(target)}
                            className="rounded-xl text-sm"
                          >
                            {def?.label ?? target}
                            {target === blockType && <span className="ml-auto text-primary">✓</span>}
                          </DropdownMenuItem>
                        );
                      })}
                    </React.Fragment>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

        </>
      )}
    </div>
  );
};
