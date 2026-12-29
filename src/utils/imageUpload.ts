/**
 * Compresses an uploaded payment screenshot image into a compact JPEG data URL
 * so it stays safely under the Firestore document size limit (max 150,000 chars).
 */

const MAX_DATA_URL_LENGTH = 140000;

export function compressPaymentScreenshot(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, or WebP).'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Image file is too large (max 10 MB before compression).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scales = [
          { maxDim: 560, quality: 0.62 },
          { maxDim: 480, quality: 0.52 },
          { maxDim: 380, quality: 0.44 },
          { maxDim: 300, quality: 0.36 },
        ];

        for (const step of scales) {
          const ratio = Math.min(1, step.maxDim / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * ratio));
          const height = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Browser image processing is unavailable.'));
            return;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', step.quality);
          if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
            resolve(dataUrl);
            return;
          }
        }

        reject(new Error('Screenshot could not be compressed small enough. Try cropping it first.'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function compressSupportIcon(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, or WebP).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Icon file is too large (max 5 MB).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Unable to read the selected icon file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid icon image file.'));
      img.onload = () => {
        const MAX_ICON_LEN = 55000;
        const attempts: Array<{ size: number; mime: 'image/png' | 'image/webp' | 'image/jpeg'; quality: number }> = [
          { size: 128, mime: 'image/webp', quality: 0.85 },
          { size: 112, mime: 'image/png', quality: 1 },
          { size: 96, mime: 'image/webp', quality: 0.72 },
          { size: 96, mime: 'image/jpeg', quality: 0.72 },
          { size: 72, mime: 'image/jpeg', quality: 0.65 },
        ];

        for (const attempt of attempts) {
          const ratio = Math.min(1, attempt.size / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * ratio));
          const height = Math.max(1, Math.round(img.height * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Browser image processing is unavailable.'));
            return;
          }
          if (attempt.mime === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, width, height);
          } else {
            ctx.clearRect(0, 0, width, height);
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL(attempt.mime, attempt.quality);
          if (
            dataUrl.length <= MAX_ICON_LEN &&
            /^data:image\/(png|jpeg|webp);base64,/.test(dataUrl)
          ) {
            resolve(dataUrl);
            return;
          }
        }

        reject(new Error('Icon could not be compressed small enough. Please use a smaller image.'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function normalizeTxRefKey(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 64);
}
