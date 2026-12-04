# TODO

Ödeme akışından kalan işler. Akışın tamamı ve admin runbook'u:
[`docs/flows/payment.md`](./docs/flows/payment.md).

## Karar: cron ödemelere bakmıyor

Cron yalnızca süresi geçen siparişleri `expired` yapıyor. Callback ve webhook'un ikisinin de
sonuçlandıramadığı ödemeler bilerek admin'e bırakıldı (test aşaması, ödeme hacmi çok düşük). Webhook,
iyzico'ya ulaşılamadığında 500 dönüyor; iyzico onu 15 dakikada bir, en fazla 3 kez tekrar gönderiyor.
Önceki cron mutabakatı (token başına sorgu, tekrar deneme takvimi, zaman bütçesi) kaldırıldı;
callback ve webhook yolunu düzelten parçalar kaldı: `5122`/`5124` whitelist'i, 10 sn istek timeout'u,
`reversePayment`'ın iptal başarısız olunca reporting API'den kontrol etmesi.

## Gerçek paraya geçmeden önce

- [ ] **Reporting API ile günlük mutabakat.** `/v2/reporting/payment/transactions` ile günün ödeme
      ve iptalleri veritabanıyla karşılaştırılır; admin'e bırakılan durumların hepsini (kaybolan
      callback ve webhook, aynı sayfada tekrar deneme, başarısız iade) yakalar. Önce `payments`
      tablosuna iyzico `paymentId` kolonu gerekiyor (rapor token taşımıyor). Sandbox bulguları: GET
      imzası query string'siz yalnızca path ile; ödeme yoksa `status: success` ve boş `payments`;
      yanlış anahtar HTTP 401 (`errorCode 5`); ödeme ve iptal 1 sn içinde raporda; reddedilen deneme
      `paymentStatus: 0`, başarılı `1`; aynı sayfadaki her deneme ayrı `paymentId` alıyor; günlük
      işlem listesinde reddedilen denemeler görünmüyor. `basketId` iyzico'nun kendi numarası,
      eşleştirme `paymentConversationId` ile; tutarlar lira.

## Orta

- [ ] **Sipariş sayfası süren ödemeyi göstermiyor** (`src/app/orders/[orderId]/_components/order-summary/index.tsx`).
      Callback gelip iyzico sorgusu başarısız olunca misafir hâlâ "Öde" butonunu görüyor ve tekrar
      ödeyebiliyor; kartında kısa süre iki çekim görür. Son ödeme `pending` iken "Ödemeniz kontrol
      ediliyor" gibi bir durum gösterilmeli.

## Düşük

- [ ] **`updateOrders` iki ayrı filtreyi tek fonksiyonda dallandırıyor**
      (`src/dal/order/mutations.ts:95`). `backend.md` §5'e göre DAL fonksiyonu tek sorgu, mantıksız
      olmalı; iki ayrı fonksiyona bölünmeli (örn. `updateOrdersByUserEvent`, `expireOrders`).
