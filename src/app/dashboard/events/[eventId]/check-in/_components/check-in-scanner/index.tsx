"use client";

import type { IDetectedBarcode, IScannerError } from "@yudiel/react-qr-scanner";
import { CameraOffIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { checkInTicketAction } from "@/actions/ticket";
import { Skeleton } from "@/components/ui/skeleton";
import type { CheckInOutcome } from "@/schemas/ticket";

import ManualEntry from "./manual-entry";
import ScanResult from "./scan-result";

// The camera and its decoder exist only in the browser, and are loaded only here.
const Scanner = dynamic(() => import("@yudiel/react-qr-scanner").then(({ Scanner }) => Scanner), {
  ssr: false,
  loading: () => <Skeleton className="size-full" />,
});

// How long a result stays on screen before the next guest is scanned.
const RESULT_DURATION_MS = 2500;
// The camera reads a code many times a second; the same code within this
// window is the same guest.
const REPEAT_WINDOW_MS = 4000;

const CAMERA_ERRORS: Partial<Record<IScannerError["kind"], string>> = {
  "permission-denied":
    "Kamera izni verilmedi. Tarayıcı ayarlarından izin verin ya da bilet kodunu elle girin.",
  "no-camera": "Kamera bulunamadı. Bilet kodunu elle girebilirsiniz.",
  "in-use": "Kamera başka bir uygulama tarafından kullanılıyor.",
  "insecure-context": "Kamera yalnızca güvenli (https) bağlantıda çalışır.",
};

interface CheckInScannerProps {
  eventId: string;
}

export default function CheckInScanner({ eventId }: CheckInScannerProps) {
  const router = useRouter();
  const [outcome, setOutcome] = useState<CheckInOutcome | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  // One request at a time, even between renders.
  const isBusyRef = useRef(false);
  const lastScanRef = useRef<{ qrToken: string; scannedAt: number } | null>(null);
  const resultTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resultTimerRef.current), []);

  function handleDismiss() {
    window.clearTimeout(resultTimerRef.current);
    setOutcome(null);
  }

  // Resolves to whether the code was checked (a scan result is shown).
  async function checkIn(qrToken: string): Promise<boolean> {
    if (isBusyRef.current) return false;
    isBusyRef.current = true;
    setIsPending(true);
    const result = await checkInTicketAction(eventId, { qrToken });
    isBusyRef.current = false;
    setIsPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }

    setOutcome(result.data);
    navigator.vibrate?.(result.data.result === "valid" ? 120 : [120, 80, 120]);
    window.clearTimeout(resultTimerRef.current);
    resultTimerRef.current = window.setTimeout(() => setOutcome(null), RESULT_DURATION_MS);
    // The checked-in count on the page changed.
    router.refresh();
    return true;
  }

  function handleScan(codes: IDetectedBarcode[]) {
    const qrToken = codes[0]?.rawValue;
    if (!qrToken) return;
    const now = Date.now();
    const last = lastScanRef.current;
    if (last && last.qrToken === qrToken && now - last.scannedAt < REPEAT_WINDOW_MS) return;
    lastScanRef.current = { qrToken, scannedAt: now };
    void checkIn(qrToken);
  }

  function handleError(error: IScannerError) {
    setCameraError(
      CAMERA_ERRORS[error.kind] ?? "Kamera açılamadı. Bilet kodunu elle girebilirsiniz.",
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border bg-muted">
        {cameraError ? (
          <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center">
            <CameraOffIcon aria-hidden className="size-8 text-muted-foreground" />
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">{cameraError}</p>
          </div>
        ) : (
          <Scanner
            onScan={handleScan}
            onError={handleError}
            constraints={{ facingMode: "environment" }}
            formats={["qr_code"]}
            paused={outcome !== null || isPending}
            sound={false}
            components={{ finder: true, torch: true }}
            classNames={{ container: "size-full", video: "size-full object-cover" }}
          />
        )}
        {outcome && <ScanResult outcome={outcome} onDismiss={handleDismiss} />}
      </div>
      <ManualEntry isPending={isPending} onSubmit={checkIn} />
    </div>
  );
}
