import "server-only";

import { toBuffer } from "qrcode";

// A PNG, since email clients block SVG and data: images; it is sent as an
// inline attachment. Level M survives a scuffed or dim phone screen.
export async function createQrCodeImage(value: string): Promise<Buffer> {
  return toBuffer(value, { type: "png", width: 240, margin: 2, errorCorrectionLevel: "M" });
}
