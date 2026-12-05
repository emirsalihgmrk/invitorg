import { CalendarHeartIcon, CreditCardIcon, QrCodeIcon } from "lucide-react";

const HIGHLIGHTS = [
  { Icon: CalendarHeartIcon, label: "Davetini oluştur" },
  { Icon: CreditCardIcon, label: "Ödemeyi kolayca al" },
  { Icon: QrCodeIcon, label: "QR ile girişleri yönet" },
];

export default function LoginIntro() {
  return (
    <aside className="hidden max-w-md lg:block">
      <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
        Küçük etkinlikler, güzel buluşmalar
      </p>
      <h2 className="mt-5 font-serif text-5xl leading-tight font-medium tracking-tight text-balance">
        Güzel bir buluşma, kolay bir başlangıçla.
      </h2>
      <p className="mt-5 leading-relaxed text-muted-foreground">
        Davetini paylaş, biletlerini yönet, misafirlerini kapıda karşıla.
      </p>
      <ul className="mt-9 flex flex-col gap-4">
        {HIGHLIGHTS.map(({ Icon, label }) => (
          <li key={label} className="flex items-center gap-3 text-sm">
            <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-primary">
              <Icon aria-hidden className="size-4" />
            </span>
            {label}
          </li>
        ))}
      </ul>
    </aside>
  );
}
