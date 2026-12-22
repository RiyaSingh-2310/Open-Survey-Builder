import { debugLog, debugWarn } from '@/lib/logger';
import { useQuerySurveys } from './survey/useQuerySurveys';
import { useMutateSurvey } from './survey/useMutateSurvey';
import { useMutateFolder } from './survey/useMutateFolder';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/providers/AuthProvider';
import { Survey } from '@/types/survey';
import { Survey as OrganizationSurvey, SurveyOrganization } from '@/types/survey-organization';
import { dbSurveyToOrganizationSurvey, surveyToOrganizationSurvey } from '@/utils/type-mappers';
import { moveSurveyInOrganization } from '@/features/survey-editor/lib/sidebar-organization';
import { saveProjectOrder } from '@/features/survey-editor/lib/project-order';
import { toast } from '@/components/ui/sonner';

export function useSurveyData() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: surveyData, isLoading, error: queryError } = useQuerySurveys();
  const { createSurvey, deleteSurvey: deleteApiSurvey, updateSurvey } = useMutateSurvey();
  const { createFolder, deleteFolder: deleteApiFolder, updateFolder } = useMutateFolder();

  const updateSurveyOrder = async (
    activeId: string,
    overId?: string,
    targetFolderId?: string | null,
  ) => {
    debugLog(`Moving survey ${activeId} to position of ${overId ?? 'folder target'}`);

    const current = queryClient.getQueryData<SurveyOrganization>(['surveys']) ?? surveyData;
    const activeSurvey = findSurveyById(activeId);
    if (!current || !activeSurvey) return;

    const overSurvey = overId ? findSurveyById(overId) : null;
    const nextFolderId =
      targetFolderId !== undefined
        ? targetFolderId
        : (overSurvey ? overSurvey.folderId ?? null : undefined);

    if (nextFolderId === undefined) {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      return;
    }

    const next = moveSurveyInOrganization(current, { activeId, overId, targetFolderId: nextFolderId });
    if (next === current) return;

    // Show the new order immediately and remember it, then sync a folder change with the server.
    queryClient.setQueryData(['surveys'], next);
    saveProjectOrder(user?.id, next);

    if ((activeSurvey.folderId ?? null) !== (nextFolderId ?? null)) {
      try {
        await updateSurvey({
          surveyId: activeId,
          updates: {
            folderId: nextFolderId,
          },
          includeAssociations: true,
          skipInvalidation: true,
        });

        queryClient.invalidateQueries({ queryKey: ['surveys'] });
      } catch (error) {
        console.error("Error moving survey between folders:", error);
        // Put the list (and the remembered order) back the way it was.
        queryClient.setQueryData(['surveys'], current);
        saveProjectOrder(user?.id, current);
        toast.error('Could not move the project', { description: 'Please try again.' });
      }
    }
  };

  // Helper function to find a survey by ID across all folders and unorganized surveys
  const findSurveyById = (id: string): OrganizationSurvey | null => {
    if (!surveyData) return null;
    
    // Check unorganized surveys first
    const unorganizedMatch = surveyData.unorganizedSurveys.find(s => s.id === id);
    if (unorganizedMatch) return unorganizedMatch;
    
    // Then check in folders
    for (const folder of surveyData.folders) {
      const folderMatch = folder.surveys.find(s => s.id === id);
      if (folderMatch) return folderMatch;
    }
    
    return null;
  };

  // Properly handle survey deletion with error handling
  const deleteSurvey = async (id: string) => {
    try {
      await deleteApiSurvey(id);
      // After successful deletion, invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      return true;
    } catch (error) {
      console.error("Error deleting survey:", error);
      throw error;
    }
  };

  // Properly handle folder deletion with error handling
  const deleteFolder = async (id: string) => {
    try {
      await deleteApiFolder(id);
      // After successful deletion, invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      return true;
    } catch (error) {
      console.error("Error deleting folder:", error);
      throw error;
    }
  };

  return {
    surveyData,
    isLoading,
    error: queryError,
    createFolder,
    createSurvey,
    deleteSurvey,
    deleteFolder,
    updateFolder,
    updateSurveyOrder,
    userId: user?.id
  };
}
