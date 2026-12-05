import { CreditCardIcon, Link2Icon, QrCodeIcon, TicketIcon } from "lucide-react";

const FEATURES = [
  {
    Icon: Link2Icon,
    title: "Sana özel davet sayfası",
    description: "Etkinliğini özel bir linkle paylaş; davetin doğru kişilere ulaşsın.",
  },
  {
    Icon: TicketIcon,
    title: "Bilet türleri ve kontenjan",
    description: "Farklı bilet seçeneklerini ve katılımcı sayısını tek yerden yönet.",
  },
  {
    Icon: CreditCardIcon,
    title: "Online ödeme",
    description: "Misafirlerin biletlerini davet sayfasından kolayca satın alsın.",
  },
  {
    Icon: QrCodeIcon,
    title: "QR bilet ve giriş kontrolü",
    description: "Her bilette QR kodu hazır; girişleri kapıda hızlıca kontrol et.",
  },
];

export default function Features() {
  return (
    <section className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
          Her şey yerli yerinde
        </p>
        <h2 className="mt-4 font-serif text-4xl leading-tight font-medium tracking-tight sm:text-5xl">
          Davetinden <br />
          kapıdaki karşılamaya.
        </h2>
        <p className="mt-5 max-w-sm leading-relaxed text-muted-foreground">
          Küçük ve özel etkinlikleri düzenlemek için ihtiyacın olanlar, baştan sona tek akışta.
        </p>
      </div>
      <div className="grid gap-x-8 sm:grid-cols-2">
        {FEATURES.map(({ Icon, title, description }) => (
          <article key={title} className="border-t py-6">
            <Icon aria-hidden className="size-5 text-primary" />
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
