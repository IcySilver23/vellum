import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/**
 * Writes the export to the cache directory, then hands it to the system share
 * sheet so the collector chooses where it goes. expo-sharing has no web support
 * path we can rely on (Web Share needs HTTPS), so `saveExport.web.ts` downloads
 * the file instead.
 */
export async function saveExport(
  fileName: string,
  contents: string,
  mimeType: string,
): Promise<void> {
  const file = new File(Paths.cache, fileName);
  if (file.exists) file.delete();
  file.create();
  await file.write(contents);

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error('Sharing is not available on this device');
  }

  await Sharing.shareAsync(file.uri, {
    dialogTitle: 'Export collection',
    // iOS maps the .csv extension itself; passing the MIME type there would append
    // a second extension. Android needs it to offer spreadsheet apps.
    ...(Platform.OS === 'android' ? { mimeType } : {}),
  });
}
