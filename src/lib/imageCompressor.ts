export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

export async function compressImageFile(
  file: File,
  maxDimension = 760,
  quality = 0.72
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('من فضلك اختر ملف صورة صالح.');
  }

  const originalBytes = file.size;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('الصورة تالفة أو غير مدعومة.'));
      image.onload = () => resolve(image);
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('المتصفح لا يدعم ضغط الصور.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  // Prefer compact WebP, fall back to JPEG
  let dataUrl = canvas.toDataURL('image/webp', quality);
  if (!dataUrl.startsWith('data:image/webp')) {
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  // If still above 260KB, step down quality once more for ultra-fast GitHub uploads
  let compressedBytes = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
  if (compressedBytes > 260 * 1024) {
    dataUrl = canvas.toDataURL(
      dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg',
      0.56
    );
    compressedBytes = Math.round((dataUrl.length - dataUrl.indexOf(',') - 1) * 0.75);
  }

  return {
    dataUrl,
    originalBytes,
    compressedBytes,
    width: canvas.width,
    height: canvas.height,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
