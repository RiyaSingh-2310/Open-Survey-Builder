-- Additive, production-safe columns and a uniqueness table for submission restrictions.
ALTER TABLE `SurveyResponse`
  ADD COLUMN `respondentName` VARCHAR(191) NULL,
  ADD COLUMN `deviceTokenHash` VARCHAR(191) NULL;

CREATE INDEX `SurveyResponse_surveyId_participantEmail_idx` ON `SurveyResponse`(`surveyId`, `participantEmail`);
CREATE INDEX `SurveyResponse_surveyId_deviceTokenHash_idx` ON `SurveyResponse`(`surveyId`, `deviceTokenHash`);

CREATE TABLE `SurveyDuplicateKey` (
  `id` VARCHAR(191) NOT NULL,
  `surveyId` VARCHAR(191) NOT NULL,
  `kind` VARCHAR(191) NOT NULL,
  `keyHash` VARCHAR(191) NOT NULL,
  `responseId` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `SurveyDuplicateKey_surveyId_kind_keyHash_key`(`surveyId`, `kind`, `keyHash`),
  INDEX `SurveyDuplicateKey_responseId_idx`(`responseId`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `SurveyDuplicateKey`
  ADD CONSTRAINT `SurveyDuplicateKey_surveyId_fkey`
  FOREIGN KEY (`surveyId`) REFERENCES `Survey`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;
