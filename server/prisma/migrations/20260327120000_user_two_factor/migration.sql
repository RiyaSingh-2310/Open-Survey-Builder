-- AlterTable
ALTER TABLE `User` ADD COLUMN `twoFactorEnabled` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `twoFactorSecret` TEXT NULL,
    ADD COLUMN `twoFactorTempSecret` TEXT NULL,
    ADD COLUMN `twoFactorBackupHashes` TEXT NULL;
