import React, { useEffect, useState } from 'react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface BulkDeleteResponsesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  count: number;
  isDeleting: boolean;
  onConfirm: (softDelete: boolean) => void;
}

/** Confirmation for deleting / hiding several selected responses at once. */
export const BulkDeleteResponsesDialog: React.FC<BulkDeleteResponsesDialogProps> = ({
  open,
  onOpenChange,
  count,
  isDeleting,
  onConfirm,
}) => {
  const [hideOnly, setHideOnly] = useState(true);

  useEffect(() => {
    if (open) setHideOnly(true);
  }, [open]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md" data-testid="bulk-delete-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {hideOnly ? 'Hide' : 'Delete'} {count} response{count === 1 ? '' : 's'}?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The selected responses will no longer appear in the summary, submissions or exports.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="bulk-soft-delete"
              checked={hideOnly}
              onCheckedChange={(checked) => setHideOnly(checked === true)}
            />
            <Label htmlFor="bulk-soft-delete" className="text-sm">
              Hide instead of permanently delete (recommended)
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">
            {hideOnly
              ? 'Hidden responses stay in the database and can be restored by an administrator.'
              : 'Permanent deletion cannot be undone.'}
          </p>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            data-testid="bulk-delete-confirm"
            disabled={isDeleting}
            onClick={(event) => {
              event.preventDefault();
              onConfirm(hideOnly);
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {isDeleting ? 'Working…' : hideOnly ? 'Hide responses' : 'Delete permanently'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
