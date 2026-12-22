import { compressToJpeg } from "@/shared/vendor/hhis_wasm_utils";

export async function compressImageFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const raw = new Uint8Array(await file.arrayBuffer());
    const compressed = await compressToJpeg(raw);
    if (compressed.byteLength === 0 || compressed.byteLength >= file.size) return file;
    const name = `${file.name.replace(/\.[^.]+$/, "")}.jpg`;
    return new File([compressed as BlobPart], name, { type: "image/jpeg" });
  } catch {
    return file;
  }
}
