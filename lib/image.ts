export async function prepare(file: File, rotate = false) {
  if (file.size > 10485760 || !/^image\/(png|webp|jpeg)$/.test(file.type))
    throw Error("Choose a PNG, JPG or WebP up to 10 MB.");
  const im = await createImageBitmap(file, { imageOrientation: "from-image" });
  const c = document.createElement("canvas"),
    s = Math.min(1, 1500 / Math.max(im.width, im.height));
  c.width = (rotate ? im.height : im.width) * s;
  c.height = (rotate ? im.width : im.height) * s;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, c.width, c.height);
  if (rotate) {
    ctx.translate(c.width, 0);
    ctx.rotate(Math.PI / 2);
  }
  ctx.filter = "contrast(115%)";
  ctx.drawImage(im, 0, 0, im.width * s, im.height * s);
  im.close();
  return c.toDataURL("image/jpeg", 0.86);
}
