import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

// Payment proofs on iOS and Android, kept in the app's documents folder.
// Only the file name (key) is stored: the folder's path can change on app updates.
// The web version is in proofStorage.web.js.

const getFile = (key) => new File(Paths.document, key);

export async function saveProof(key, asset) {
  new File(asset.uri).copy(getFile(key));
}

export async function getProofUri(key) {
  const file = getFile(key);
  return file.exists ? file.uri : null;
}

export function releaseProofUri() {}

export async function deleteProof(key) {
  const file = getFile(key);
  if (file.exists) file.delete();
}

export function openProof(uri, mimeType) {
  return Sharing.shareAsync(uri, { mimeType });
}
