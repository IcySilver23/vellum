import * as ImagePicker from 'expo-image-picker';

import { IMAGE_MAX_BYTES } from './validation';

export interface PickedImage {
  uri: string;
  /** Web only: the browser File object, so the upload skips reading the URI. */
  file?: Blob;
  mimeType?: string | null;
}

/** Opens the photo library. Must run straight from a press on web. */
export async function pickImage(aspect: [number, number] = [4, 3]): Promise<PickedImage | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect,
    quality: 0.7,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  return {
    uri: asset.uri,
    file: asset.file ? (asset.file as unknown as Blob) : undefined,
    mimeType: asset.mimeType ?? null,
  };
}

/** Sends the picked photo to Convex storage and returns its storage id. */
export async function uploadImage(picked: PickedImage, uploadUrl: string): Promise<string> {
  let blob: Blob;
  if (picked.file) {
    blob = picked.file;
  } else {
    const fileResponse = await fetch(picked.uri);
    if (!fileResponse.ok) throw new Error('Could not read the photo. Try another one.');
    blob = await fileResponse.blob();
  }
  if (blob.size > IMAGE_MAX_BYTES) {
    throw new Error('That photo is too large. Choose one under 8 MB.');
  }
  const contentType = blob.type || picked.mimeType || 'image/jpeg';
  const uploadResponse = await fetch(uploadUrl, {
    method: 'POST',
    headers: { 'Content-Type': contentType },
    body: blob,
  });
  if (!uploadResponse.ok) throw new Error('Could not upload the photo. Try again.');
  const data = (await uploadResponse.json()) as { storageId?: string };
  if (!data.storageId) throw new Error('Could not upload the photo. Try again.');
  return data.storageId;
}
