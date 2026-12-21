import fs from 'fs';
import multer from 'multer';
import path from 'path';
import type { Request } from 'express';
import { config } from './config.js';

const avatarMimeTypes = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
} as const;

const brandingMimeTypes = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
} as const;

const recordingMimeTypes = {
  'audio/ogg': '.ogg',
  'audio/webm': '.webm',
  'audio/wav': '.wav',
  'audio/mpeg': '.mp3',
  'video/webm': '.webm',
  'video/mp4': '.mp4',
  'video/ogg': '.ogg',
} as const;

const ensureDirectory = (directory: string) => {
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
};

const sanitizeFilename = (filename: string) => filename.replace(/[^a-zA-Z0-9._-]/g, '-');

const createStorage = (
  directory: string,
  prefix: string,
  extensionByMimeType: Record<string, string>,
) =>
  multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirectory(directory);
      cb(null, directory);
    },
    filename: (_req, file, cb) => {
      const safeExtension = extensionByMimeType[file.mimetype] || path.extname(file.originalname).toLowerCase();
      const baseName = path.basename(file.originalname, path.extname(file.originalname));

      cb(
        null,
        `${Date.now()}-${prefix}-${sanitizeFilename(baseName)}${safeExtension}`,
      );
    },
  });

const createUploader = (
  directory: string,
  allowedMimeTypes: Record<string, string>,
  fileSize: number,
  invalidTypeMessage: string,
) =>
  multer({
    storage: createStorage(directory, path.basename(directory), allowedMimeTypes),
    limits: {
      fileSize,
    },
    fileFilter: (_req, file, cb) => {
      if (Object.prototype.hasOwnProperty.call(allowedMimeTypes, file.mimetype)) {
        cb(null, true);
        return;
      }

      cb(new Error(invalidTypeMessage));
    },
  });

export const avatarUploadsDir = path.join(config.uploadsDir, 'avatars');
export const brandingUploadsDir = path.join(config.uploadsDir, 'branding');
export const recordingUploadsDir = path.join(config.uploadsDir, 'recordings');

export const avatarUpload = createUploader(
  avatarUploadsDir,
  avatarMimeTypes,
  10 * 1024 * 1024,
  'Invalid file type. Only image files are allowed.'
);

export const brandingUpload = createUploader(
  brandingUploadsDir,
  brandingMimeTypes,
  15 * 1024 * 1024,
  'Invalid file type. Only SVG, PNG, JPG, JPEG, or WebP images are allowed.'
);

export const recordingUpload = createUploader(
  recordingUploadsDir,
  recordingMimeTypes,
  50 * 1024 * 1024,
  'Invalid file type. Only audio and video files are allowed.'
);

export const buildAvatarUrl = (req: Request, filename: string) => (
  `/uploads/avatars/${filename}`
);

export const buildBrandingUrl = (_req: Request, filename: string) => (
  `/uploads/branding/${filename}`
);

/** Strip executable content from uploaded SVG before it is served. */
export const sanitizeSvgContent = (raw: string) => (
  raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
);

export const sanitizeUploadedSvgFile = (absolutePath: string) => {
  if (path.extname(absolutePath).toLowerCase() !== '.svg') {
    return;
  }
  const raw = fs.readFileSync(absolutePath, 'utf8');
  fs.writeFileSync(absolutePath, sanitizeSvgContent(raw), 'utf8');
};

/**
 * The multipart Content-Type is client supplied, so also check the file's real magic bytes.
 * SVG is text and is handled by `sanitizeUploadedSvgFile` instead.
 */
export const hasValidImageSignature = (absolutePath: string, mimeType: string) => {
  if (mimeType === 'image/svg+xml') return true;
  let header: Buffer;
  try {
    const fd = fs.openSync(absolutePath, 'r');
    try {
      header = Buffer.alloc(12);
      fs.readSync(fd, header, 0, 12, 0);
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
  switch (mimeType) {
    case 'image/png':
      return header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/jpeg':
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    case 'image/gif':
      return ['GIF87a', 'GIF89a'].includes(header.subarray(0, 6).toString('latin1'));
    case 'image/webp':
      return header.subarray(0, 4).toString('latin1') === 'RIFF' && header.subarray(8, 12).toString('latin1') === 'WEBP';
    default:
      return false;
  }
};

/** Deletes the stored file and returns false when its content does not match the declared image type. */
export const rejectInvalidImageUpload = (file: { path: string; mimetype: string }) => {
  if (hasValidImageSignature(file.path, file.mimetype)) return false;
  try {
    fs.unlinkSync(file.path);
  } catch {
    // already gone
  }
  return true;
};

export const buildRecordingStoragePath = (filename: string) => path.posix.join('recordings', filename);

export const getRecordingAbsolutePath = (storagePath: string) => path.join(config.uploadsDir, storagePath);
