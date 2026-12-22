/** Saves bytes / text as a file through a temporary link (works for large files, revokes the object URL afterwards). */
export const downloadFile = (content: string | Uint8Array, fileName: string, mimeType: string): void => {
  const blob = new Blob([content as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Give the browser a moment to start the download before the URL disappears.
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
