const MAX_IMAGE_WIDTH = 800;
const MAX_DATA_URL_LENGTH = 500_000;

/**
 * Resizes an uploaded image file in the browser to at most 800 px wide
 * and returns a compressed JPEG data URL suitable for storing in Firestore.
 */
export async function resizeImageToJpegDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file.');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error('Could not read the selected image.'));
      element.src = objectUrl;
    });

    const scale =
      img.naturalWidth > MAX_IMAGE_WIDTH
        ? MAX_IMAGE_WIDTH / img.naturalWidth
        : 1;
    const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not prepare the image processor.');
    }

    // Fill white background so transparent PNGs convert cleanly to JPEG
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const qualities = [0.82, 0.72, 0.62, 0.5, 0.38];
    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    throw new Error(
      'This photo is still too large after resizing. Please try a simpler photo.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
