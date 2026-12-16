import type { Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../prisma.js';
import {
  createPublicFormAccessToken,
  isSurveyPasswordProtected,
  prepareSurveySettingsForStorage,
  settingsNeedLegacyPasswordUpgrade,
  verifyPublicFormPassword,
} from '../lib/public-form-access.js';

const logControllerError = (scope: string, error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error(`[${scope}] ${message}`);
};

export const unlockPublicForm = async (req: Request, res: Response) => {
  const { publicCode } = req.params;
  const password = typeof req.body?.password === 'string'
    ? req.body.password
    : '';

  try {
    const survey = await prisma.survey.findUnique({
      where: { publicCode: publicCode as string },
    });

    if (!survey || !survey.isPublished) {
      return res.status(404).json({ message: 'Survey not found or not published' });
    }

    if (!isSurveyPasswordProtected(survey)) {
      return res.status(400).json({ message: 'Password protection is not enabled' });
    }

    const isValidPassword = await verifyPublicFormPassword(survey, password);

    if (!isValidPassword) {
      return res.status(401).json({ message: 'Incorrect password' });
    }

    // Best-effort upgrade of legacy plaintext form passwords after a successful unlock.
    if (settingsNeedLegacyPasswordUpgrade(survey.settings)) {
      try {
        const existingSettings = (
          survey.settings
          && typeof survey.settings === 'object'
          && !Array.isArray(survey.settings)
        ) ? survey.settings as Record<string, unknown> : {};
        const existingAccess = (
          existingSettings.access
          && typeof existingSettings.access === 'object'
          && !Array.isArray(existingSettings.access)
        ) ? existingSettings.access as Record<string, unknown> : {};
        const existingProtection = (
          existingAccess.passwordProtection
          && typeof existingAccess.passwordProtection === 'object'
          && !Array.isArray(existingAccess.passwordProtection)
        ) ? existingAccess.passwordProtection as Record<string, unknown> : {};

        const upgradedSettings = await prepareSurveySettingsForStorage(survey.settings, {
          ...existingSettings,
          access: {
            ...existingAccess,
            passwordProtection: {
              ...existingProtection,
              enabled: true,
              password,
            },
          },
        });

        await prisma.survey.update({
          where: { id: survey.id },
          data: {
            settings: upgradedSettings as Prisma.InputJsonValue,
          },
        });
      } catch (upgradeError) {
        logControllerError('publicFormAccess.legacyPasswordUpgrade', upgradeError);
      }
    }

    return res.json({
      accessToken: createPublicFormAccessToken(survey.id, survey.publicCode || publicCode as string),
    });
  } catch (error) {
    logControllerError('publicFormAccess.unlockPublicForm', error);
    return res.status(500).json({ message: 'Error unlocking form' });
  }
};
