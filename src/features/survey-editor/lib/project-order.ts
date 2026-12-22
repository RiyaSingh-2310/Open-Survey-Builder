import type { Survey, SurveyOrganization } from '@/types/survey-organization';

/**
 * Sidebar project order, remembered per account in this browser. The API has no position field for surveys, so the
 * order the user chose by dragging is stored as one id list per list (`unorganized` or a folder id) and re-applied
 * every time the survey list is loaded. Surveys the list has not seen yet (new ones) stay on top, newest first,
 * exactly like before; ids of deleted surveys are dropped on the next save.
 */
const STORAGE_PREFIX = 'sb_project_order:';
const UNORGANIZED_KEY = 'unorganized';

export type StoredProjectOrder = Record<string, string[]>;

const storageKey = (userId: string) => `${STORAGE_PREFIX}${userId}`;
const listKey = (folderId: string | null | undefined) => folderId ?? UNORGANIZED_KEY;

export const loadProjectOrder = (userId: string | null | undefined): StoredProjectOrder => {
  if (!userId) return {};
  try {
    const raw = localStorage.getItem(storageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: StoredProjectOrder = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(value) && value.every((item) => typeof item === 'string')) {
        result[key] = value as string[];
      }
    }
    return result;
  } catch {
    return {};
  }
};

export const orderFromOrganization = (organization: SurveyOrganization): StoredProjectOrder => ({
  [UNORGANIZED_KEY]: organization.unorganizedSurveys.map((survey) => survey.id),
  ...Object.fromEntries(organization.folders.map((folder) => [folder.id, folder.surveys.map((survey) => survey.id)])),
});

export const saveProjectOrder = (userId: string | null | undefined, organization: SurveyOrganization) => {
  if (!userId) return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(orderFromOrganization(organization)));
  } catch {
    // Storage full or unavailable: the order simply is not remembered after a reload.
  }
};

const applyToList = (surveys: Survey[], storedIds: string[] | undefined): Survey[] => {
  if (!storedIds || storedIds.length === 0) return surveys;
  const rank = new Map(storedIds.map((id, index) => [id, index]));
  const fresh = surveys.filter((survey) => !rank.has(survey.id));
  const known = surveys
    .filter((survey) => rank.has(survey.id))
    .sort((left, right) => (rank.get(left.id) as number) - (rank.get(right.id) as number));
  return [...fresh, ...known].map((survey, index) => ({ ...survey, order: index }));
};

export const applyProjectOrder = (
  organization: SurveyOrganization,
  stored: StoredProjectOrder,
): SurveyOrganization => ({
  ...organization,
  folders: organization.folders.map((folder) => ({
    ...folder,
    surveys: applyToList(folder.surveys, stored[listKey(folder.id)]),
  })),
  unorganizedSurveys: applyToList(organization.unorganizedSurveys, stored[UNORGANIZED_KEY]),
});
