import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

const TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  pdf: 'application/pdf',
};
const ALLOWED = [...new Set(Object.values(TYPES))];
const MAX_BYTES = 10 * 1024 * 1024;

// Resolves to { uri, file, name, mimeType }, or null if the user cancels.
// Throws an Error with a displayable message when the file can't be used.
function toProof({ uri, file, name, mimeType, size }) {
  const type = mimeType || TYPES[(name || uri).split('.').pop().toLowerCase()];
  if (!ALLOWED.includes(type)) throw new Error('Please choose a JPG, PNG, WebP or PDF file.');
  if (size > MAX_BYTES) throw new Error('The file is too large. The limit is 10 MB.');
  return { uri, file, name: name || 'Payment proof', mimeType: type };
}

export async function pickProofImage() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
  });
  if (result.canceled) return null;
  const { uri, file, fileName, mimeType, fileSize } = result.assets[0];
  return toProof({ uri, file, name: fileName, mimeType, size: fileSize });
}

export async function pickProofFile() {
  const result = await DocumentPicker.getDocumentAsync({ type: ALLOWED, base64: false });
  if (result.canceled) return null;
  return toProof(result.assets[0]);
}
