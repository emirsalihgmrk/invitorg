# TODO

`cron-expired-holds` dalının code review'undan kalan sorunlar. Bulgular doğrulanmadı; düzeltmeden
önce koda karşı kontrol edilmeli. Ödeme akışı: [`docs/flows/payment.md`](./docs/flows/payment.md).

## Yüksek

- [x] **iyzico hata yanıtı "ödenmedi" sayılıyor** (`src/lib/iyzico.ts`). Sandbox'ta denendi:
      ödenmemiş sayfa her yaşta `5122`, bilinmeyen token `5124`, bozuk imza `1000`, yanlış API
      anahtarı `1001` dönüyor. Artık yalnızca `5122` ve `5124` "ödeme yok" sayılıyor
      (`NO_PAYMENT_ERROR_CODES`); diğer her hata fırlatılıyor ve ödeme `pending` kalıyor.
- [ ] **Takılan ödemeler cron'u tıkayabilir** (`src/dal/order/queries.ts:41`). Her çalışma en eski
      100 `pending` ödemeyi alıyor; sorgusu sürekli hata atan ödemeler her partinin başında kalır ve
      100 tane birikirse yenilere hiç sıra gelmez. Seçenekler: deneme sayısı / son deneme zamanı
      tutup atlamak, ya da belli bir yaştan sonra manuel incelemeye bırakmak. Whitelist'ten sonra
      daha önemli: iyzico hataları artık ödemeyi kapatmıyor, `pending` bırakıyor.
- [x] **Siparişler expire olmayabilir.** Expire artık cron'un ilk adımı; her iyzico isteği 10 sn
      sonra kesiliyor (`REQUEST_TIMEOUT_MS`), 40 sn'den sonra yeni ödemeye başlanmıyor
      (`PAYMENT_RECONCILE_SECONDS`), route'ta `maxDuration = 60`. Fonksiyon bir ödemenin ortasında
      öldürülmüyor.

## Orta

- [x] **`reversePayment` her iptal hatasında iadeye düşüyor.** İptal başarısız olursa önce reporting
      API'den ödemenin iade edilip edilmediğine bakılıyor (`isPaymentRefunded`); edilmişse iade
      denenmiyor. "Gün sonu geçti" için belgelenmiş bir kod yok; aynı gün iade `10223` ile
      reddedildiği için geçici bir iptal hatası karta iade olarak yansımıyor.
- [ ] **Reddedilen kartla aynı sayfada tekrar deneme cron'a görünmüyor**
      (`src/services/order.ts:143`). Deneme başarılı olup callback ve webhook kaybolursa ödeme
      `failed` kalır; cron yalnızca `pending` okuduğu için para iade edilmez. Cron, terk penceresi
      içindeki (`isPaymentAbandoned` değil) `failed` ödemeleri de okumalı.
- [x] **`refundPayment` alanları eksik olabilir.** Geçersiz: iyzico API referansına göre V2 iadede
      yalnızca `paymentId` ve `price` zorunlu; `ip`, `conversationId`, `currency` isteğe bağlı.
- [ ] **Sipariş sayfası süren ödemeyi göstermiyor** (`src/app/orders/[orderId]/_components/order-summary/index.tsx`).
      Callback gelip iyzico sorgusu başarısız olunca misafir hâlâ "Öde" butonunu görüyor ve tekrar
      ödeyebiliyor; kartında kısa süre iki çekim görür. Son ödeme `pending` iken "Ödemeniz kontrol
      ediliyor" gibi bir durum gösterilmeli.

- [ ] **Reporting API ile günlük mutabakat.** 5 dakikalık cron checkout form API'siyle kalıyor;
      reporting API ayrı, günlük bir job'da kullanılmalı: `/v2/reporting/payment/transactions` ile
      günün ödeme ve iptalleri veritabanıyla karşılaştırılır. Reddedilen kartla tekrar deneme
      maddesini ve başarısız iadelerin tekrar denenmesini çözer. Önce `payments` tablosuna iyzico
      `paymentId` kolonu gerekiyor (rapor token taşımıyor). Sandbox bulguları: GET imzası query
      string'siz yalnızca path ile; ödeme yoksa `status: success` ve boş `payments`; yanlış anahtar
      HTTP 401 (`errorCode 5`); ödeme ve iptal 1 sn içinde raporda. `basketId` iyzico'nun kendi
      numarası, eşleştirme `paymentConversationId` ile; tutarlar lira. Denenmedi: reddedilen kartın
      raporda nasıl göründüğü (`paymentStatus 2`?).

## Düşük

- [ ] **Cron'da N+1 okuma** (`src/services/order.ts:380`). `getPayments` yalnızca `providerRef`
      döndürüyor, `confirmPaymentService` her ödemeyi `getPayment` ile yeniden okuyor (100'e kadar
      fazladan sorgu). Ayrıca `getPaymentsService` etrafındaki `cache`, anahtarı her çağrıda yeni bir
      `Date` olduğu için hiçbir şeyi yeniden kullanmıyor; kaldırılabilir.
- [ ] **`updateOrders` iki ayrı filtreyi tek fonksiyonda dallandırıyor**
      (`src/dal/order/mutations.ts:95`). `backend.md` §5'e göre DAL fonksiyonu tek sorgu, mantıksız
      olmalı; iki ayrı fonksiyona bölünmeli (örn. `updateOrdersByUserEvent`, `expireOrders`).
