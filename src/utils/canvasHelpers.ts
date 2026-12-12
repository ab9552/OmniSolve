import { CropRegion } from "../types";

/**
 * Render a sample question text & layout into a canvas data URL
 */
export function generateScenarioCanvasDataUrl(
  title: string,
  category: string,
  problemText: string,
  bgColor: string,
  textColor: string,
  width = 860,
  height = 500
): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, bgColor);
  grad.addColorStop(1, "#020617");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.fillRect(0, 0, width, 52);

  ctx.font = "bold 13px sans-serif";
  ctx.fillStyle = textColor;
  ctx.fillText(`${category.toUpperCase()} · ${title}`, 28, 31);

  ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(24, 74, width - 48, height - 98, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.font = "18px sans-serif";
  const lines = wrapText(ctx, problemText, width - 96);

  let y = 114;
  lines.forEach((line) => {
    if (
      line.startsWith("A)") ||
      line.startsWith("B)") ||
      line.startsWith("C)") ||
      line.startsWith("D)")
    ) {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 17px sans-serif";
    } else if (line.startsWith("Uncaught") || line.startsWith("  at ")) {
      ctx.fillStyle = "#f87171";
      ctx.font = "16px monospace";
    } else if (line.startsWith("Option ")) {
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 17px sans-serif";
    } else {
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "18px sans-serif";
    }
    ctx.fillText(line, 48, y);
    y += 28;
  });

  return canvas.toDataURL("image/jpeg", 0.85);
}

/**
 * Compress & downscale image data URLs for ultra-fast API upload & Gemini vision inference
 */
export function compressImageForFastSolve(
  srcDataUrl: string,
  maxWidth = 1024,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetW = Math.round(img.width * scale);
      const targetH = Math.round(img.height * scale);

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } else {
        resolve(srcDataUrl);
      }
    };
    img.onerror = () => resolve(srcDataUrl);
    img.src = srcDataUrl;
  });
}

/**
 * Crops a data URL image using given CropRegion percentages
 */
export function cropImageDataUrl(
  srcDataUrl: string,
  crop: CropRegion
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const cropX = (crop.x / 100) * img.width;
      const cropY = (crop.y / 100) * img.height;
      const cropW = (crop.width / 100) * img.width;
      const cropH = (crop.height / 100) * img.height;

      canvas.width = Math.max(cropW, 10);
      canvas.height = Math.max(cropH, 10);

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(
          img,
          cropX,
          cropY,
          cropW,
          cropH,
          0,
          0,
          canvas.width,
          canvas.height
        );
      }
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = srcDataUrl;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const resultLines: string[] = [];
  const rawLines = text.split("\n");

  rawLines.forEach((rawLine) => {
    const words = rawLine.split(" ");
    let currentLine = "";

    words.forEach((word) => {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        resultLines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    });
    if (currentLine) {
      resultLines.push(currentLine);
    }
  });

  return resultLines;
}
