/** Web export: a Blob download, which every browser supports without HTTPS restrictions. */
export async function saveExport(fileName: string, contents: string, mimeType: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Give the browser time to start the download before dropping the blob.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
