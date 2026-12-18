/**
 * Shrinks a picked image in the browser before upload: longest side 900px, JPEG ~0.82.
 * Keeps uploads small (~80-150 KB) and strips EXIF (location, camera) from phone photos.
 */
export async function prepareProfilePhoto(file: File): Promise<{ dataBase64: string; contentType: string }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a photo');
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('That photo could not be opened. Please choose another one.');
  });
  const max = 900;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not process this photo');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  return { dataBase64: dataUrl.split(',', 2)[1] ?? '', contentType: 'image/jpeg' };
}
