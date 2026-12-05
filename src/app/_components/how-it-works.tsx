import {
  ArrowRightIcon,
  QrCodeIcon,
  Share2Icon,
  TicketCheckIcon,
  WandSparklesIcon,
} from "lucide-react";

const STEPS = [
  {
    Icon: WandSparklesIcon,
    title: "Etkinliğini oluştur",
    description: "Buluşmanın detaylarını ve bilet seçeneklerini ekle.",
  },
  {
    Icon: Share2Icon,
    title: "Linkini paylaş",
    description: "Davetini sana özel bir bağlantıyla gönder.",
  },
  {
    Icon: TicketCheckIcon,
    title: "Misafirler bilet alıp ödesin",
    description: "Bilet seçimi ve ödeme tek bir sayfada tamamlansın.",
  },
  {
    Icon: QrCodeIcon,
    title: "QR ile giriş yap",
    description: "Kapıda bileti okut, misafirlerini karşıla.",
  },
];

export default function HowItWorks() {
  return (
    <section id="nasil-calisir" className="bg-muted/60">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <div className="max-w-xl">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            Dört küçük adım
          </p>
          <h2 className="mt-4 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
            Sen ev sahipliği yap. <br className="hidden sm:block" />
            Akış bizde.
          </h2>
        </div>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {STEPS.map(({ Icon, title, description }, index) => (
            <li key={title} className="relative flex flex-col items-start border-t pt-5">
              <span className="flex size-11 items-center justify-center rounded-full bg-background text-primary">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="mt-5 text-xs font-medium tracking-[0.15em] text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 font-semibold">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
              {index < STEPS.length - 1 && (
                <ArrowRightIcon
                  aria-hidden
                  className="absolute top-8 right-0 hidden size-4 text-muted-foreground/70 lg:block"
                />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
