const defaultCrop = { x: 0.5, y: 0.5, zoom: 1 };

function cropRectangle(image, monitor, crop) {
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  const scale = Math.max(monitor.width / sourceWidth, monitor.height / sourceHeight) * crop.zoom;
  const width = monitor.width / scale;
  const height = monitor.height / scale;
  const x = Math.max(0, Math.min(sourceWidth - width, crop.x * sourceWidth - width / 2));
  const y = Math.max(0, Math.min(sourceHeight - height, crop.y * sourceHeight - height / 2));
  return { x, y, width, height };
}

function drawWallpaper(context, image, monitor, layout, crop) {
  const width = monitor.width;
  const height = monitor.height;
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  if (layout === "fill") {
    const frame = cropRectangle(image, monitor, crop);
    context.drawImage(image, frame.x, frame.y, frame.width, frame.height, 0, 0, width, height);
    return;
  }
  if (layout === "stretch") {
    context.drawImage(image, 0, 0, width, height);
    return;
  }
  if (layout === "tile") {
    context.fillStyle = context.createPattern(image, "repeat");
    context.fillRect(0, 0, width, height);
    return;
  }
  const scale = layout === "center" ? 1 : Math.min(width / sourceWidth, height / sourceHeight);
  const fittedWidth = sourceWidth * scale;
  const fittedHeight = sourceHeight * scale;
  context.drawImage(image, (width - fittedWidth) / 2, (height - fittedHeight) / 2, fittedWidth, fittedHeight);
}

async function renderWallpaperFile(image, monitor, { layout, crop }) {
  const canvas = document.createElement("canvas");
  canvas.width = monitor.width;
  canvas.height = monitor.height;
  const context = canvas.getContext("2d", { alpha: false });
  context.imageSmoothingQuality = "high";
  drawWallpaper(context, image, monitor, layout, crop);
  const file = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.93));
  canvas.width = canvas.height = 0;
  if (!file) throw new Error("Görsel hazırlanamadı.");
  return file.arrayBuffer();
}
