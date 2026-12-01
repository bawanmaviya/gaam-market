import sharp from "sharp";

export const MAX_UPLOAD = 3 * 1024 * 1024;
export class InvalidImage extends Error {}
export async function readImage(request: Request) {
  const type = request.headers.get("content-type") ?? "";
  const formats: Record<string,string> = {"image/jpeg":"jpeg","image/png":"png","image/webp":"webp"};
  if (!Object.hasOwn(formats,type)) throw new InvalidImage("Choose a JPEG, PNG or WebP image.");
  if (Number(request.headers.get("content-length")) > MAX_UPLOAD) throw new InvalidImage("Choose an image under 3 MiB.");
  const reader = request.body?.getReader();
  if (!reader) throw new InvalidImage("Choose an image.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    length += value.length;
    if (length > MAX_UPLOAD) { await reader.cancel(); throw new InvalidImage("Choose an image under 3 MiB."); }
    chunks.push(value);
  }
  try {
    const input = sharp(Buffer.concat(chunks), {limitInputPixels:16000000, failOn:"warning"});
    const meta = await input.metadata();
    if (meta.format !== formats[type] || (meta.pages ?? 1) > 1) throw new Error();
    return await input.rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();
  } catch { throw new InvalidImage("This image could not be decoded safely."); }
}
