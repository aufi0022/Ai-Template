import { GeneratedDesign, CardStyle, WebhookResponse } from './types';

export const formatBytes = (bytes: number): string => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};

export const compressImage = (file: File, targetMB: number = 2): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 2000;
        let width = img.width;
        let height = img.height;

        if (Math.max(width, height) > maxDim) {
          const ratio = maxDim / Math.max(width, height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not get canvas context'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.9;
        const attemptCompression = () => {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          // Base64 length * 0.75 is approx size in bytes
          const sizeMB = (dataUrl.length * 0.75) / (1024 * 1024);

          if (sizeMB <= targetMB || quality < 0.2) {
            resolve(dataUrl);
          } else {
            quality -= 0.1;
            attemptCompression();
          }
        };

        attemptCompression();
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

// Simulation for local testing (when no webhook is provided)
export const simulateWebhookResponse = async (
  brideName: string,
  groomName: string,
  style: CardStyle,
  isPremium: boolean
): Promise<WebhookResponse> => {
  await new Promise((resolve) => setTimeout(resolve, 2000)); // Simulate network delay

  const count = isPremium ? 10 : 3;
  const designs: GeneratedDesign[] = Array.from({ length: count }).map((_, i) => ({
    designName: `${style.charAt(0).toUpperCase() + style.slice(1)} Design ${i + 1}`,
    downloadUrl: '#',
    variationIndex: i + 1,
    style,
  }));

  return {
    success: true,
    message: isPremium
      ? '🎉 Premium designs generated successfully!'
      : '✨ Free designs generated successfully!',
    data: {
      brideName,
      groomName,
      totalDesigns: count,
      designs,
    },
  };
};

export const generatePlaceholderImage = (
  bride: string,
  groom: string,
  style: CardStyle,
  index: number
): string => {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Background
  const gradient = ctx.createLinearGradient(0, 0, 600, 400);
  if (style === 'traditional') {
    gradient.addColorStop(0, '#7f1d1d');
    gradient.addColorStop(1, '#b45309');
  } else if (style === 'modern') {
    gradient.addColorStop(0, '#fbcfe8');
    gradient.addColorStop(1, '#f472b6');
  } else {
    gradient.addColorStop(0, '#f3f4f6');
    gradient.addColorStop(1, '#d1d5db');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 600, 400);

  // Text
  ctx.fillStyle = style === 'traditional' ? '#ffffff' : '#1f2937';
  ctx.textAlign = 'center';
  
  ctx.font = 'bold 32px "Noto Sans"';
  ctx.fillText(`${groom} & ${bride}`, 300, 200);
  
  ctx.font = '16px "Noto Sans"';
  ctx.fillText(`Design Variation ${index + 1}`, 300, 240);

  return canvas.toDataURL('image/jpeg');
};
