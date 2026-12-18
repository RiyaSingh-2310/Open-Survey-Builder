import React from 'react';
import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ManualSaveBarProps {
  pendingChanges: boolean;
  isSaving?: boolean;
  saveError?: string | null;
  onSave: () => void | Promise<void>;
  label?: string;
}

export const ManualSaveBar: React.FC<ManualSaveBarProps> = ({
  pendingChanges,
  isSaving = false,
  saveError = null,
  onSave,
  label = 'Save',
}) => (
  <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-2xl border border-border/70 bg-background/95 px-4 py-3 shadow-[0_12px_40px_rgba(15,15,15,0.08)] backdrop-blur">
    <div className="text-sm text-muted-foreground">
      {saveError
        ? 'Save failed — your edits are still in the editor.'
        : pendingChanges
          ? 'You have unsaved changes.'
          : 'All changes saved.'}
    </div>
    <Button
      type="button"
      onClick={() => {
        void onSave();
      }}
      disabled={isSaving || (!pendingChanges && !saveError)}
      className="gap-2"
    >
      <Save className="h-4 w-4" />
      {isSaving ? 'Saving…' : label}
    </Button>
  </div>
);
