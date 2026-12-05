import StatusPage from "@/components/shared/status-page";

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      title="Sayfa bulunamadı"
      description="Aradığınız etkinlik ya da sayfa kaldırılmış veya link hatalı olabilir."
      href="/"
      actionLabel="Ana sayfaya dön"
    />
  );
}
