import StatusPage from "@/components/shared/status-page";

export default function Forbidden() {
  return (
    <StatusPage
      code="403"
      title="Erişim yok"
      description="Bu sayfayı görüntüleme yetkiniz bulunmuyor."
      href="/dashboard"
      actionLabel="Panele dön"
    />
  );
}
