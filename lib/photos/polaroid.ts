/** Develops an image into an instant-film print, in the browser. Re-encoding drops EXIF and location data. */
export async function toPolaroid(file: File): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("this image couldn’t be read");
  });
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = 880; // 88 × 107 mm, the classic print
  canvas.height = 1070;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fbf7ee";
  ctx.fillRect(0, 0, 880, 1070);
  ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 45, 55, 790, 790);
  img.close();
  // Per pixel, because canvas filters are missing in some Safari versions.
  const pixels = ctx.getImageData(45, 55, 790, 790);
  const d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const grain = (Math.random() - 0.5) * 18;
    d[i] = d[i] * 0.86 + 34 + grain; // lifted blacks, warm highlights
    d[i + 1] = d[i + 1] * 0.84 + 28 + grain;
    d[i + 2] = d[i + 2] * 0.74 + 36 + grain;
  }
  ctx.putImageData(pixels, 45, 55);
  const vignette = ctx.createRadialGradient(440, 450, 260, 440, 450, 580);
  vignette.addColorStop(0, "#2a140000");
  vignette.addColorStop(1, "#2a140055");
  ctx.fillStyle = vignette;
  ctx.fillRect(45, 55, 790, 790);
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("this image couldn’t be developed"))), "image/jpeg", 0.88),
  );
}
