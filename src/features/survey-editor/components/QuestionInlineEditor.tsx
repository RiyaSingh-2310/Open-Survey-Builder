import React, { useCallback, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Calculator, EyeOff, Link2, Trash2, Volume2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { Question, QuestionBlockType } from '@/types/survey';
import {
  getNormalizedBlockType,
  isChoiceBlock,
  isContentBlock,
  isScaleBlock,
  isTextInputBlock,
} from '@/features/survey-editor/lib/editor-blocks';
import { useQuestionMedia } from '@/features/survey-editor/hooks/useQuestionMedia';
import { useQuestionOptions } from '@/features/survey-editor/hooks/useQuestionOptions';
import { duplicateOption, findInvalidOptionIds, getBulkInsertTargets, setOptionOrder, shuffleOptions } from '@/features/survey-editor/lib/option-order';
import { BulkInsertOptionsDialog } from './BulkInsertOptionsDialog';
import { DuplicateOptionButton, OptionListFooter, OptionListHeader, OptionListIssues } from './OptionListToolbar';
import { SortableOptionList } from './SortableOptionList';
import { MatrixEditor } from './MatrixEditor';

interface QuestionInlineEditorProps {
  question: Question;
  isActive: boolean;
  isDragging?: boolean;
  /** 1-based display serial among answerable questions */
  serialNumber?: number | null;
  onActivate?: (element: HTMLElement) => void;
  onSelect?: () => void;
  onQuestionChange: (updated: Question) => void;
}

// ── Editor helpers ───────────────────────────────────────────────────────────

const buildBadge = (index: number, badgeType: 'off' | 'letters' | 'numbers' = 'letters'): string | null => {
  if (badgeType === 'off') return null;
  if (badgeType === 'numbers') return String(index + 1);
  return String.fromCharCode(65 + index);
};

/**
 * Editable choice options on the survey canvas.
 * Respondent answer controls are configured here; they are interactive on the public form.
 */
const ChoiceOptionsEditor: React.FC<{
  question: Question;
  onQuestionChange: (updated: Question) => void;
}> = ({ question, onQuestionChange }) => {
  const blockType = getNormalizedBlockType(question);
  const badge = question.badgeType ?? 'letters';
  const { addOption, deleteOption, updateOptionText } = useQuestionOptions(question, onQuestionChange);
  const [bulkOpen, setBulkOpen] = useState(false);
  const isRanking = question.type === 'ranking';
  const isMulti = question.type === 'checkboxes' || blockType === 'multiSelect' || blockType === 'checkboxes';
  const isDropdown = blockType === 'dropdown' || blockType === 'multiSelect';
  const isSingleChoice = blockType === 'multipleChoice';
  const noun = isRanking ? 'item' : 'option';
  const issues = findInvalidOptionIds(question.options);

  const title = isRanking ? (
    <>
      Ranking items
      <span className="ml-2 font-normal normal-case tracking-normal text-muted-foreground/50">(respondents drag to rank)</span>
    </>
  ) : (
    <>
      {isDropdown
        ? blockType === 'multiSelect'
          ? 'Multi-select options'
          : 'Dropdown options'
        : isMulti
          ? 'Multiple choice options'
          : 'Single choice options'}
      <span className="ml-2 font-normal normal-case tracking-normal text-muted-foreground/50">
        {isDropdown
          ? '(dropdown for respondents)'
          : isMulti
            ? '(checkboxes for respondents)'
            : '(radio buttons for respondents)'}
      </span>
    </>
  );

  return (
    <div className="mt-4 space-y-2">
      <OptionListHeader
        title={title}
        noun={noun}
        count={question.options.length}
        onShuffle={() => onQuestionChange(setOptionOrder(question, shuffleOptions(question.options)))}
      />
      <SortableOptionList
        items={question.options}
        itemLabel={noun}
        onReorder={(next) => onQuestionChange(setOptionOrder(question, next))}
      >
        {(option, index, handle) => (
          <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-muted/15 py-2.5 pl-2 pr-4">
            {handle}
            {isRanking ? (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-[11px] font-semibold text-muted-foreground" aria-hidden>
                {index + 1}
              </div>
            ) : isMulti ? (
              <Checkbox disabled className="shrink-0 opacity-60" aria-hidden tabIndex={-1} />
            ) : isSingleChoice || !isDropdown ? (
              <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border/70 bg-background" aria-hidden />
            ) : (
              badge !== 'off' && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-background text-[11px] font-semibold text-muted-foreground">
                  {buildBadge(index, badge)}
                </div>
              )
            )}
            <Input
              value={option.text}
              onChange={(event) => updateOptionText(option.id, event.target.value)}
              onClick={(event) => event.stopPropagation()}
              placeholder={`${isRanking ? 'Item' : 'Option'} ${index + 1}`}
              className="h-9 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
              aria-label={`${isRanking ? 'Item' : 'Option'} ${index + 1} label`}
              aria-invalid={issues.blank.has(option.id) || issues.duplicate.has(option.id) || undefined}
            />
            {question.randomizeOptions === true && (
              <label
                className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground"
                onClick={(event) => event.stopPropagation()}
              >
                <Switch
                  checked={option.fixed === true}
                  onCheckedChange={(checked) => onQuestionChange({
                    ...question,
                    options: question.options.map((candidate) => (
                      candidate.id === option.id ? { ...candidate, fixed: checked || undefined } : candidate
                    )),
                  })}
                  aria-label={`Keep option ${index + 1} in position`}
                  className="scale-75"
                />
                Keep position
              </label>
            )}
            <DuplicateOptionButton
              noun={noun}
              index={index}
              onDuplicate={() => onQuestionChange({ ...question, options: duplicateOption(question.options, option.id) })}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="shrink-0 rounded-full text-muted-foreground hover:text-destructive"
              onClick={(event) => {
                event.stopPropagation();
                deleteOption(option.id);
              }}
              aria-label={`Remove ${noun} ${index + 1}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </SortableOptionList>
      {question.allowOther && (
        <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border/60 bg-muted/10 px-4 py-3">
          <span className="text-sm italic text-muted-foreground/60">Other…</span>
        </div>
      )}
      <OptionListIssues options={question.options} noun={noun} />
      <OptionListFooter
        noun={noun}
        onAdd={() => addOption(`${isRanking ? 'Item' : 'Option'} ${question.options.length + 1}`)}
        onBulkInsert={() => setBulkOpen(true)}
      />
      <BulkInsertOptionsDialog
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        targets={getBulkInsertTargets(false, isRanking)}
        question={question}
        onApply={onQuestionChange}
      />
    </div>
  );
};

/** Read-only sketch of the 0–10 NPS scale with promoter / passive / detractor ranges. */
const NpsPreview: React.FC<{ question: Question }> = ({ question }) => (
  <div className="mt-4 space-y-3" data-testid="nps-preview">
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: 11 }, (_, score) => (
        <div
          key={score}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/15 text-sm font-medium text-foreground/70"
        >
          {score}
        </div>
      ))}
    </div>
    <div className="flex justify-between gap-4 text-xs text-muted-foreground/70">
      <span>{question.scaleLeftLabel || 'Not at all likely'}</span>
      <span>{question.scaleRightLabel || 'Extremely likely'}</span>
    </div>
    <p className="text-[11px] text-muted-foreground/60">
      Detractors 0–6 · Passives 7–8 · Promoters 9–10
      {question.npsFollowUp?.enabled ? ' · Follow-up question enabled' : ''}
    </p>
  </div>
);

const ScalePreview: React.FC<{ question: Question }> = ({ question }) => {
  // Likert-style scales are answered as 1..N by respondents, so the sketch must not start at 0.
  const isOptionScale = question.type.startsWith('likert') && question.options.length > 0;
  const start = question.scaleStart ?? (isOptionScale ? 1 : 0);
  const end = question.scaleEnd ?? (isOptionScale ? question.options.length : (question.options.length > 0 ? question.options.length - 1 : 10));
  const step = question.scaleStep ?? 1;
  const ticks: number[] = [];
  for (let v = start; v <= end; v += step) ticks.push(v);
  const display = ticks.length > 12 ? ticks.filter((_, i) => i % Math.ceil(ticks.length / 12) === 0) : ticks;

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap gap-2">
        {display.map((v) => (
          <div
            key={v}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/60 bg-muted/15 text-sm font-medium text-foreground/70"
          >
            {v}
          </div>
        ))}
      </div>
      {(question.scaleLeftLabel || question.scaleCenterLabel || question.scaleRightLabel) && (
        <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground/70">
          <div className="text-left">{question.scaleLeftLabel || ''}</div>
          <div className="text-center">{question.scaleCenterLabel || ''}</div>
          <div className="text-right">{question.scaleRightLabel || ''}</div>
        </div>
      )}
    </div>
  );
};

/**
 * Non-interactive sketch of the respondent text input.
 * Creators configure placeholder/validation here; respondents type on the public form.
 */
const TextInputPreview: React.FC<{ question: Question }> = ({ question }) => {
  const placeholder = question.placeholder || 'Type your answer here…';
  const isLong = question.inputType === 'textarea';
  const blockType = getNormalizedBlockType(question);
  const previewLabel =
    blockType === 'number'
      ? 'Number input preview'
      : blockType === 'email'
        ? 'Email input preview'
        : blockType === 'phoneNumber'
          ? 'Phone input preview'
          : blockType === 'link'
            ? 'URL input preview'
            : blockType === 'date'
              ? 'Date picker preview'
              : blockType === 'time'
                ? 'Time picker preview'
                : blockType === 'dateRange'
                  ? 'Date range picker preview'
                : blockType === 'longText'
                  ? 'Long answer preview'
                  : 'Short answer preview';

  return (
    <div className="mt-4 space-y-2">
      <div className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground/70">
        {previewLabel}
      </div>
      <div
        aria-hidden
        className={cn(
          'flex w-full rounded-2xl border border-dashed border-border/60 bg-muted/10 px-4 text-sm text-muted-foreground/55',
          isLong ? 'min-h-[88px] items-start py-3' : 'h-12 items-center',
        )}
      >
        {placeholder}
      </div>
    </div>
  );
};

const ContentEditor: React.FC<{
  question: Question;
  blockType: QuestionBlockType;
  onChange: (text: string) => void;
}> = ({ question, blockType, onChange }) => {
  if (blockType === 'divider') {
    return <div className="mt-4 h-px w-full bg-border/70" />;
  }

  if (blockType === 'pageBreak') {
    return (
      <div className="mt-4 rounded-2xl border border-dashed border-border/60 bg-muted/10 px-4 py-3 text-sm text-muted-foreground">
        Page break — respondents move to the next page
      </div>
    );
  }

  const sharedProps = {
    value: question.text,
    onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value),
    onClick: (e: React.MouseEvent) => e.stopPropagation(),
    rows: 1,
  };

  switch (blockType) {
    case 'title':
      return (
        <Textarea
          {...sharedProps}
          placeholder="Page title"
          className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-5xl font-bold tracking-tight text-foreground/90 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
        />
      );
    case 'heading1':
    case 'heading':
      return (
        <Textarea
          {...sharedProps}
          placeholder="Section heading"
          className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-4xl font-semibold tracking-tight text-foreground/90 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
        />
      );
    case 'heading2':
      return (
        <Textarea
          {...sharedProps}
          placeholder="Subsection heading"
          className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-2xl font-semibold text-foreground/80 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
        />
      );
    case 'heading3':
      return (
        <Textarea
          {...sharedProps}
          placeholder="Minor heading"
          className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-xl font-semibold text-foreground/70 shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
        />
      );
    case 'label':
      return (
        <Textarea
          {...sharedProps}
          placeholder="SECTION LABEL"
          className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-[11px] font-bold uppercase tracking-[0.28em] text-muted-foreground shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/40"
        />
      );
    case 'textBlock':
      return (
        <Textarea
          value={question.text}
          onChange={(e) => onChange(e.target.value)}
          onClick={(e) => e.stopPropagation()}
          rows={3}
          placeholder="Add supporting context for this part of the form."
          className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-base leading-7 text-muted-foreground shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
        />
      );
    default:
      return null;
  }
};

const MediaBlockPreview: React.FC<{ question: Question; blockType: QuestionBlockType }> = ({
  question,
  blockType,
}) => {
  if ((blockType === 'image' || blockType === 'video') && question.media?.url) {
    return (
      <div className="mt-4 overflow-hidden rounded-3xl border border-border/60 bg-muted/[0.04]">
        {question.media.type === 'image' ? (
          <img
            src={question.media.url}
            alt={question.text || 'Uploaded media'}
            className="max-h-80 w-full object-contain bg-muted/[0.06]"
          />
        ) : (
          <video
            src={question.media.url}
            controls
            className="max-h-80 w-full bg-black/80"
          />
        )}
      </div>
    );
  }

  if (blockType === 'audio' && question.embedUrl) {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border/60 bg-muted/10 px-4 py-4 text-sm text-foreground/75">
        <Volume2 className="h-4 w-4 text-muted-foreground" />
        <span className="truncate">{question.embedUrl}</span>
      </div>
    );
  }

  if ((blockType === 'embed' || blockType === 'payment') && question.embedUrl) {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-2xl border border-border/60 bg-muted/10 px-4 py-4 text-sm text-foreground/75">
        <Link2 className="h-4 w-4 text-muted-foreground" />
        <span className="truncate">{question.embedUrl}</span>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-2xl border border-dashed border-border/60 bg-muted/10 px-4 py-4 text-sm text-muted-foreground/60">
      {blockType === 'payment'
        ? 'Add a checkout URL inline.'
        : blockType === 'embed'
          ? 'Add an embed URL inline.'
          : blockType === 'audio'
            ? 'Add an audio URL inline.'
            : 'Upload media inline.'}
    </div>
  );
};

// ── System block (hidden / calculated) ──────────────────────────────────────

const SystemBlockCard: React.FC<{
  question: Question;
  isDragging: boolean;
  onSelect?: () => void;
}> = ({ question, isDragging, onSelect }) => {
  const isHiddenField = question.type === 'hiddenField';
  const Icon = isHiddenField ? EyeOff : Calculator;
  const label = isHiddenField ? 'Hidden field' : 'Calculated field';
  const description = isHiddenField
    ? `Key: ${question.fieldKey || 'not set'}${question.fieldDefaultValue ? ` · Default: ${question.fieldDefaultValue}` : ''}`
    : `${question.fieldName || 'unnamed'} (${question.fieldValueType ?? 'number'})`;

  return (
    <div
      onMouseDownCapture={() => onSelect?.()}
      className={cn(
        'rounded-3xl border border-dashed bg-muted/[0.04] px-6 py-4 transition-all duration-150 cursor-default',
        'border-border/60 hover:border-border',
        isDragging && 'opacity-50',
      )}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted/40 text-muted-foreground">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <div className="text-sm font-semibold text-foreground/80">{label}</div>
          <div className="text-[11px] text-muted-foreground/60">{description}</div>
        </div>
      </div>
    </div>
  );
};

// ── Main component ───────────────────────────────────────────────────────────

const QuestionInlineEditor: React.FC<QuestionInlineEditorProps> = ({
  question,
  isActive: _isActive,
  isDragging = false,
  serialNumber = null,
  onSelect,
  onQuestionChange,
}) => {
  const blockType = getNormalizedBlockType(question);
  const isContent = isContentBlock(question);
  const isSystem = question.type === 'hiddenField' || question.type === 'calculatedField';
  const { handleMediaUpload, removeQuestionMedia } = useQuestionMedia(question, onQuestionChange);

  const handleTextChange = useCallback(
    (text: string) => onQuestionChange({ ...question, text }),
    [question, onQuestionChange],
  );

  const handleDescriptionChange = useCallback(
    (description: string) => onQuestionChange({ ...question, description }),
    [question, onQuestionChange],
  );

  const handleEmbedUrlChange = useCallback(
    (embedUrl: string) => onQuestionChange({ ...question, embedUrl }),
    [question, onQuestionChange],
  );

  if (isSystem) {
    return (
      <SystemBlockCard
        question={question}
        isDragging={isDragging}
        onSelect={onSelect}
      />
    );
  }

  const showOptions = isChoiceBlock(question) && question.type !== 'matrix';
  const showScale = isScaleBlock(question);
  const showTextInput = isTextInputBlock(question);
  const showMatrix = question.type === 'matrix';
  const showAdvanced =
    question.type === 'fileUpload' ||
    question.type === 'signature' ||
    question.type === 'payment' ||
    question.type === 'recaptcha';

  return (
    <div
      onMouseDownCapture={() => onSelect?.()}
      onFocusCapture={() => onSelect?.()}
      className={cn(
        'group/inline relative rounded-[32px] border border-border/70 bg-background px-8 py-7 shadow-[0_10px_40px_rgba(15,15,15,0.05)] transition-all duration-200',
        'hover:border-border/90 hover:shadow-[0_14px_48px_rgba(15,15,15,0.08)]',
        question.isVisible === false && 'opacity-40',
        isDragging && 'opacity-60',
      )}
    >
      {/* Content blocks render as inline-editable canvas content */}
      {isContent ? (
        <>
          {(blockType === 'title' ||
            blockType === 'heading' ||
            blockType === 'heading1' ||
            blockType === 'heading2' ||
            blockType === 'heading3' ||
            blockType === 'label' ||
            blockType === 'textBlock' ||
            blockType === 'divider' ||
            blockType === 'pageBreak') ? (
            <ContentEditor
              question={question}
              blockType={blockType}
              onChange={handleTextChange}
            />
          ) : (
            <>
              <Textarea
                value={question.text}
                onChange={(e) => handleTextChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Block caption"
                rows={1}
                className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-xl font-semibold tracking-tight shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
              />
              <div className="mt-1 flex flex-wrap items-center gap-2">
                {(blockType === 'image' || blockType === 'video') && (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = blockType === 'image'
                          ? 'image/png,image/jpeg,image/jpg,image/webp,image/gif'
                          : 'video/mp4,video/webm,video/ogg';
                        input.onchange = () => {
                          const file = input.files?.[0];
                          if (file) {
                            handleMediaUpload(file, blockType === 'image' ? 'image' : 'video');
                          }
                        };
                        input.click();
                      }}
                    >
                      {question.media ? 'Replace media' : `Upload ${blockType}`}
                    </Button>
                    {question.media && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="gap-2 rounded-full text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeQuestionMedia();
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                        Remove
                      </Button>
                    )}
                  </>
                )}
                {(blockType === 'audio' || blockType === 'embed' || blockType === 'payment') && (
                  <Input
                    value={question.embedUrl || ''}
                    onChange={(e) => handleEmbedUrlChange(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    placeholder={blockType === 'payment' ? 'https://checkout.example.com' : 'https://example.com/media'}
                    className="h-10 max-w-xl rounded-2xl border-border/60 bg-muted/10 shadow-none"
                  />
                )}
              </div>
              <MediaBlockPreview question={question} blockType={blockType} />
            </>
          )}
        </>
      ) : (
        <>
          {/* Title */}
          <div className="flex items-start gap-3">
            {typeof serialNumber === 'number' && serialNumber > 0 && (
              <span
                className="mt-1 min-w-[1.5rem] shrink-0 text-right text-2xl font-semibold tabular-nums tracking-tight text-muted-foreground/80"
                aria-hidden="true"
              >
                {serialNumber}.
              </span>
            )}
            <div className="relative min-w-0 flex-1">
              <Textarea
                value={question.text}
                onChange={(e) => handleTextChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder="Untitled question"
                rows={1}
                className="min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/30"
              />
              {question.isRequired && (
                // The asterisk sits right after the last character: an invisible copy of the text (same font and
                // width, so it wraps identically) pushes it there. Not part of the text, never intercepts clicks.
                <div
                  aria-hidden="true"
                  data-testid="required-indicator"
                  className="pointer-events-none absolute inset-0 whitespace-pre-wrap break-words text-2xl font-semibold tracking-tight"
                >
                  <span className="invisible">{question.text || 'Untitled question'}</span>
                  <span className="ml-1 text-red-500">*</span>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          <Textarea
            value={question.description ?? ''}
            onChange={(e) => handleDescriptionChange(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            placeholder="Add a hint or description…"
            rows={1}
            className="mt-1 min-h-0 w-full resize-none border-0 bg-transparent px-0 py-0 text-sm leading-6 text-muted-foreground shadow-none focus-visible:ring-0 placeholder:text-muted-foreground/25"
          />

          {/* Choice options are editable here; text/scale previews are non-interactive sketches */}
          {showOptions && (
            <ChoiceOptionsEditor question={question} onQuestionChange={onQuestionChange} />
          )}
          {showScale && <ScalePreview question={question} />}
          {question.type === 'nps' && <NpsPreview question={question} />}
          {showTextInput && <TextInputPreview question={question} />}
          {showMatrix && <MatrixEditor question={question} onQuestionChange={onQuestionChange} />}
          {showAdvanced && (
            <div className="mt-4 rounded-2xl border border-dashed border-border/60 bg-muted/10 px-4 py-4 text-sm text-muted-foreground/60">
              {question.placeholder || 'This block type will be rendered for respondents.'}
            </div>
          )}
        </>
      )}

      {/* Hidden indicator */}
      {question.isVisible === false && (
        <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-muted/60 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          <EyeOff className="h-3 w-3" />
          Hidden
        </div>
      )}
    </div>
  );
};

export default QuestionInlineEditor;
