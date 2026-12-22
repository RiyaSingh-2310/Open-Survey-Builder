import { useState } from 'react';

import { apiFetch } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const BULK_BATCH_SIZE = 500;

export function useDeleteResponses() {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const deleteResponsesByParticipant = async (
    surveyId: string,
    participantId?: string,
    participantEmail?: string,
    softDelete = false,
    deletionReason?: string,
  ) => {
    if (!participantId && !participantEmail) {
      throw new Error('Either participant ID or email must be provided');
    }

    setIsDeleting(true);

    try {
      const result = await apiFetch(`/surveys/${surveyId}/responses`, {
        method: 'DELETE',
        body: JSON.stringify({
          participantId,
          participantEmail,
          softDelete,
          deletionReason,
        }),
      }) as { count: number };

      const deletedCount = result?.count ?? 0;

      toast({
        title: 'Responses deleted successfully',
        description: `${deletedCount} response${deletedCount !== 1 ? 's' : ''} ${softDelete ? 'hidden' : 'permanently deleted'}.`,
      });

      return deletedCount;
    } catch (error) {
      console.error('Error deleting responses:', error);
      toast({
        title: 'Error deleting responses',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsDeleting(false);
    }
  };

  /** Bulk deletion of explicitly selected responses (max 1000 per request, split into batches here). */
  const deleteResponsesByIds = async (
    surveyId: string,
    responseIds: string[],
    softDelete = false,
  ) => {
    const ids = Array.from(new Set(responseIds));
    if (ids.length === 0) {
      throw new Error('Select at least one response');
    }

    setIsDeleting(true);

    try {
      let deletedCount = 0;
      for (let start = 0; start < ids.length; start += BULK_BATCH_SIZE) {
        const result = await apiFetch(`/surveys/${surveyId}/responses`, {
          method: 'DELETE',
          body: JSON.stringify({ responseIds: ids.slice(start, start + BULK_BATCH_SIZE), softDelete }),
        }) as { count: number };
        deletedCount += result?.count ?? 0;
      }

      toast({
        title: softDelete ? 'Responses hidden' : 'Responses deleted',
        description: `${deletedCount} response${deletedCount !== 1 ? 's' : ''} ${softDelete ? 'hidden' : 'permanently deleted'}.`,
      });

      return deletedCount;
    } catch (error) {
      console.error('Error deleting responses:', error);
      toast({
        title: 'Error deleting responses',
        description: error instanceof Error ? error.message : 'An unexpected error occurred',
        variant: 'destructive',
      });
      throw error;
    } finally {
      setIsDeleting(false);
    }
  };

  return {
    deleteResponsesByParticipant,
    deleteResponsesByIds,
    isDeleting,
  };
}
