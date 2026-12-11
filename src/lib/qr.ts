import "server-only";

import { toBuffer, toString } from "qrcode";

// Level M survives a scuffed or dim phone screen.
const ERROR_CORRECTION_LEVEL = "M";

// A PNG, since email clients block SVG and data: images; it is sent as an
// inline attachment.
export async function createQrCodeImage(value: string): Promise<Buffer> {
  return toBuffer(value, {
    type: "png",
    width: 240,
    margin: 2,
    errorCorrectionLevel: ERROR_CORRECTION_LEVEL,
  });
}

// For pages: scales with its box and needs no image request. The margin draws
// the white quiet zone scanners need, so it stays readable in dark mode too.
export async function createQrCodeSvg(value: string): Promise<string> {
  return toString(value, { type: "svg", margin: 2, errorCorrectionLevel: ERROR_CORRECTION_LEVEL });
}
