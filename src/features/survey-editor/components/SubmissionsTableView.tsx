import React, { useMemo, useState } from 'react';
import { Eye, Search, Trash2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDateValue, isDateWithinRange, type DateRangeValue } from '@/lib/date-time';
import { buildSubmissionRows } from '@/features/survey-editor/lib/submission-rows';
import type { Survey, SurveyResponse } from '@/types/survey';

import type { ExportFormat } from '@/features/survey-editor/lib/export/report-exports';

import { BulkDeleteResponsesDialog } from './BulkDeleteResponsesDialog';
import { ExportMenu } from './ExportMenu';
import { SubmissionDetailSheet } from './SubmissionDetailSheet';

interface SubmissionsTableViewProps {
  survey: Survey;
  responses: SurveyResponse[];
  /** Bulk export of the selected rows. */
  onExport?: (format: ExportFormat, options: { responses: SurveyResponse[] }) => void | Promise<void>;
  isExporting?: boolean;
  /** Bulk delete / hide of the selected rows. Omit to hide the delete actions. */
  onDeleteResponses?: (responseIds: string[], softDelete: boolean) => Promise<void>;
  isDeleting?: boolean;
}

export const SubmissionsTableView: React.FC<SubmissionsTableViewProps> = ({
  survey,
  responses,
  onExport,
  isExporting,
  onDeleteResponses,
  isDeleting,
}) => {
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'partial' | 'terminated'>('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({});
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const submissionRows = useMemo(() => buildSubmissionRows(survey, responses), [survey, responses]);

  const getStatusLabel = (status: 'draft' | 'partial' | 'submitted' | 'terminated') => {
    if (status === 'partial') {
      return 'Partial';
    }

    if (status === 'terminated') {
      return 'Terminated';
    }

    if (status === 'draft') {
      return 'Draft';
    }

    return 'Submitted';
  };

  const getStatusClasses = (status: 'draft' | 'partial' | 'submitted' | 'terminated') => {
    if (status === 'partial') {
      return 'border-amber-200 bg-amber-50 text-amber-700';
    }

    if (status === 'terminated') {
      return 'border-rose-200 bg-rose-50 text-rose-700';
    }

    if (status === 'draft') {
      return 'border-border bg-muted text-muted-foreground';
    }

    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  };

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    const searchedRows = normalizedSearch
      ? submissionRows.filter((row) => row.searchText.includes(normalizedSearch))
      : submissionRows;

    const statusRows = statusFilter === 'all'
      ? searchedRows
      : searchedRows.filter((row) => row.status === statusFilter);

    const rows = dateRange.from || dateRange.to
      ? statusRows.filter((row) => isDateWithinRange(row.submittedAt, dateRange))
      : statusRows;

    if (sortOrder === 'oldest') {
      return [...rows].reverse();
    }

    return rows;
  }, [search, sortOrder, statusFilter, dateRange, submissionRows]);

  // Rows that disappeared (deleted, or filtered out by a refetch) cannot stay selected.
  const knownIds = useMemo(() => new Set(submissionRows.map((row) => row.id)), [submissionRows]);
  const selectedIds = useMemo(
    () => Array.from(checkedIds).filter((id) => knownIds.has(id)),
    [checkedIds, knownIds],
  );
  const visibleIds = useMemo(() => filteredRows.map((row) => row.id), [filteredRows]);
  const allVisibleChecked = visibleIds.length > 0 && visibleIds.every((id) => checkedIds.has(id));
  const someVisibleChecked = visibleIds.some((id) => checkedIds.has(id));
  const bulkEnabled = Boolean(onExport || onDeleteResponses);

  const toggleRow = (id: string, checked: boolean) => {
    setCheckedIds((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  };

  const toggleAllVisible = (checked: boolean) => {
    setCheckedIds((previous) => {
      const next = new Set(previous);
      visibleIds.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  const selectedResponses = useMemo(
    () => submissionRows.filter((row) => checkedIds.has(row.id)).map((row) => row.response),
    [submissionRows, checkedIds],
  );

  const selectedSubmission =
    filteredRows.find((row) => row.id === selectedSubmissionId) ||
    submissionRows.find((row) => row.id === selectedSubmissionId) ||
    null;

  return (
    <>
      <section className="overflow-hidden rounded-[32px] border border-border/70 bg-background shadow-[0_14px_36px_rgba(15,15,15,0.04)]">
        <div className="border-b border-border/60 px-4 py-4 sm:px-5">
          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_180px_220px_260px]">
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/80" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search participant, email, or answers"
                className="h-12 rounded-full border-border/70 bg-muted/[0.14] pl-11 text-sm shadow-none focus-visible:ring-1"
              />
            </div>

            <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as 'newest' | 'oldest')}>
              <SelectTrigger className="h-12 rounded-full border-border/70 bg-muted/[0.14] px-4 text-sm shadow-none focus:ring-1">
                <SelectValue placeholder="Sort order" />
              </SelectTrigger>
              <SelectContent className="rounded-[24px] border-border/70 p-2">
                <SelectItem value="newest" className="rounded-2xl">Newest first</SelectItem>
                <SelectItem value="oldest" className="rounded-2xl">Oldest first</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'all' | 'submitted' | 'partial' | 'terminated')}>
              <SelectTrigger className="h-12 rounded-full border-border/70 bg-muted/[0.14] px-4 text-sm shadow-none focus:ring-1">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent className="rounded-[24px] border-border/70 p-2">
                <SelectItem value="all" className="rounded-2xl">All responses</SelectItem>
                <SelectItem value="submitted" className="rounded-2xl">Submitted</SelectItem>
                <SelectItem value="partial" className="rounded-2xl">Partial</SelectItem>
                <SelectItem value="terminated" className="rounded-2xl">Terminated</SelectItem>
              </SelectContent>
            </Select>

            <DateRangePicker
              value={dateRange}
              onChange={setDateRange}
              variant="pill"
              placeholder="Submitted between"
              aria-label="Filter by submission date range"
              max={formatDateValue(new Date())}
            />
          </div>

          <p className="mt-3 text-sm text-muted-foreground">
            {filteredRows.length} of {submissionRows.length} responses
          </p>

          {bulkEnabled && selectedIds.length > 0 && (
            <div
              className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-muted/[0.18] px-3 py-2"
              data-testid="bulk-actions"
              role="region"
              aria-label="Bulk actions for selected responses"
            >
              <span className="mr-auto text-sm font-medium text-foreground" data-testid="bulk-selected-count">
                {selectedIds.length} selected
              </span>
              {onExport && (
                <ExportMenu
                  label="Export selected"
                  size="sm"
                  includeSummaryCsv={false}
                  busy={isExporting}
                  testId="bulk-export-menu"
                  onExport={(format) => { void onExport(format, { responses: selectedResponses }); }}
                />
              )}
              {onDeleteResponses && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full border-border/70 text-destructive hover:text-destructive"
                  onClick={() => setBulkDeleteOpen(true)}
                  data-testid="bulk-delete-open"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete selected
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="rounded-full"
                onClick={() => setCheckedIds(new Set())}
                data-testid="bulk-clear"
              >
                <X className="mr-1 h-4 w-4" />
                Clear
              </Button>
            </div>
          )}
        </div>

        {filteredRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-lg font-semibold tracking-tight text-foreground">
              No matching submissions
            </p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Adjust the search query, status or date range to bring rows back into view.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3 p-4 xl:hidden">
              {bulkEnabled && (
                <label className="flex items-center gap-3 px-1 text-sm text-muted-foreground">
                  <Checkbox
                    checked={allVisibleChecked ? true : someVisibleChecked ? 'indeterminate' : false}
                    onCheckedChange={(checked) => toggleAllVisible(checked === true)}
                    aria-label="Select all shown responses"
                    data-testid="select-all-mobile"
                  />
                  Select all shown
                </label>
              )}
              {filteredRows.map((row) => (
                <div key={row.id} className="flex items-start gap-3">
                {bulkEnabled && (
                  <Checkbox
                    className="mt-5"
                    checked={checkedIds.has(row.id)}
                    onCheckedChange={(checked) => toggleRow(row.id, checked === true)}
                    aria-label={`Select response from ${row.participantLabel}`}
                    data-testid="select-row-mobile"
                  />
                )}
                <div className="min-w-0 flex-1 rounded-[24px] border border-border/70 bg-background px-4 py-4 text-left shadow-[0_10px_24px_rgba(15,15,15,0.04)]">
                <button
                  type="button"
                  className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setSelectedSubmissionId(row.id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-foreground">
                        {row.participantLabel}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {new Date(row.submittedAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className={`rounded-full border px-3 py-1 text-[11px] font-medium ${getStatusClasses(row.status)}`}>
                        {getStatusLabel(row.status)}
                      </div>
                      <div className="rounded-full border border-border/70 bg-muted/[0.16] px-3 py-1 text-[11px] font-medium text-muted-foreground">
                        {row.answerCount} answer{row.answerCount === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {row.preview.slice(0, 2).map((item) => (
                      <div key={`${row.id}-${item.questionId}`} className="text-sm leading-5 text-muted-foreground">
                        <span className="font-medium text-foreground">{item.questionLabel}:</span>{' '}
                        <span>{item.valueLabel}</span>
                      </div>
                    ))}
                    {row.preview.length > 2 && (
                      <p className="text-xs font-medium text-muted-foreground">
                        + {row.preview.length - 2} more answers
                      </p>
                    )}
                    {row.hasRecording && (
                      <p className="text-xs font-medium text-muted-foreground">
                        Recording linked
                      </p>
                    )}
                  </div>
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 w-full rounded-full border-foreground/30 font-semibold shadow-sm"
                  onClick={() => setSelectedSubmissionId(row.id)}
                  aria-label={`Preview response from ${row.participantLabel}`}
                  data-testid="preview-response-mobile"
                >
                  <Eye className="mr-2 h-4 w-4" />
                  Preview
                </Button>
                </div>
                </div>
              ))}
            </div>

            <div className="hidden xl:block">
              <Table className="min-w-[860px]">
                <TableHeader className="bg-muted/[0.18]">
                  <TableRow className="hover:bg-transparent">
                    {bulkEnabled && (
                      <TableHead className="w-10 px-4 py-4">
                        <Checkbox
                          checked={allVisibleChecked ? true : someVisibleChecked ? 'indeterminate' : false}
                          onCheckedChange={(checked) => toggleAllVisible(checked === true)}
                          aria-label="Select all shown responses"
                          data-testid="select-all"
                        />
                      </TableHead>
                    )}
                    <TableHead className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Submitted at
                    </TableHead>
                    <TableHead className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Status
                    </TableHead>
                    <TableHead className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Respondent
                    </TableHead>
                    <TableHead className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Answers
                    </TableHead>
                    <TableHead className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      Answers preview
                    </TableHead>
                    <TableHead className="px-5 py-4 text-right text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      <span className="sr-only">Open</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="cursor-pointer border-border/60 hover:bg-muted/[0.12]"
                      onClick={() => setSelectedSubmissionId(row.id)}
                      data-state={checkedIds.has(row.id) ? 'selected' : undefined}
                    >
                      {bulkEnabled && (
                        <TableCell className="w-10 px-4 py-4" onClick={(event) => event.stopPropagation()}>
                          <Checkbox
                            checked={checkedIds.has(row.id)}
                            onCheckedChange={(checked) => toggleRow(row.id, checked === true)}
                            aria-label={`Select response from ${row.participantLabel}`}
                            data-testid="select-row"
                          />
                        </TableCell>
                      )}
                      <TableCell className="px-5 py-4 text-sm text-muted-foreground">
                        {new Date(row.submittedAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-foreground">
                        <span className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-medium ${getStatusClasses(row.status)}`}>
                          {getStatusLabel(row.status)}
                        </span>
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-foreground">
                        <div className="space-y-1">
                          <p className="break-words font-medium">{row.participantLabel}</p>
                          {row.hasRecording && (
                            <p className="text-xs text-muted-foreground">Recording linked</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-5 py-4 text-sm text-foreground">
                        {row.answerCount}
                      </TableCell>
                      <TableCell className="px-5 py-4">
                        <div className="space-y-1.5">
                          {row.preview.slice(0, 2).map((item) => (
                            <div key={`${row.id}-${item.questionId}`} className="text-sm leading-5 text-muted-foreground">
                              <span className="font-medium text-foreground">{item.questionLabel}:</span>{' '}
                              <span>{item.valueLabel}</span>
                            </div>
                          ))}
                          {row.preview.length > 2 && (
                            <p className="text-xs font-medium text-muted-foreground">
                              + {row.preview.length - 2} more answers
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="w-px whitespace-nowrap px-5 py-4 text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-full border-foreground/30 font-semibold shadow-sm"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedSubmissionId(row.id);
                          }}
                          aria-label={`Preview response from ${row.participantLabel}`}
                          data-testid="preview-response"
                        >
                          <Eye className="mr-2 h-4 w-4" />
                          Preview
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>

      {onDeleteResponses && (
        <BulkDeleteResponsesDialog
          open={bulkDeleteOpen}
          onOpenChange={setBulkDeleteOpen}
          count={selectedIds.length}
          isDeleting={Boolean(isDeleting)}
          onConfirm={async (softDelete) => {
            try {
              await onDeleteResponses(selectedIds, softDelete);
              setCheckedIds(new Set());
              setBulkDeleteOpen(false);
            } catch {
              // The hook already showed the error; keep the selection so the user can retry.
            }
          }}
        />
      )}

      <SubmissionDetailSheet
        submission={selectedSubmission}
        open={selectedSubmission !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedSubmissionId(null);
          }
        }}
      />
    </>
  );
};
