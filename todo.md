# TODO

`cron-expired-holds` dalının code review'undan kalan sorunlar. Bulgular doğrulanmadı; düzeltmeden
önce koda karşı kontrol edilmeli. Ödeme akışı: [`docs/flows/payment.md`](./docs/flows/payment.md).

## Yüksek

- [ ] **iyzico hata yanıtı "ödenmedi" sayılıyor** (`src/lib/iyzico.ts:169`). `paymentStatus`
      içermeyen her `status: failure` yanıtı (sistem hatası, yanlış anahtar, rate limit) "hiçbir şey
      ödenmedi" diye dönüyor; 60 dakikadan eski ödeme `failed` olur ve cron `failed` ödemeleri bir
      daha okumaz. Gerçekten çekilmiş para ne bilete ne iadeye döner. Yalnızca terk edilmiş sayfanın
      hata kodu (`5124` "token bulunamadı", sandbox'ta doğrulanmalı) final sayılmalı; diğerleri hata
      olarak fırlatılıp ödeme `pending` kalmalı.
- [ ] **Takılan ödemeler cron'u tıkayabilir** (`src/dal/order/queries.ts:41`). Her çalışma en eski
      100 `pending` ödemeyi alıyor; sorgusu sürekli hata atan ödemeler her partinin başında kalır ve
      100 tane birikirse yenilere hiç sıra gelmez. Seçenekler: deneme sayısı / son deneme zamanı
      tutup atlamak, ya da belli bir yaştan sonra manuel incelemeye bırakmak.
- [ ] **Siparişler expire olmayabilir** (`src/services/order.ts:376`). Expire, sırayla yapılan
      100'e kadar iyzico çağrısından sonra çalışıyor ve `lib/iyzico.ts` içindeki `fetch`'te timeout
      yok; asılı kalan tek çağrı fonksiyonu süre sınırına taşır. `fetch`'e `AbortSignal.timeout`
      eklenmeli ve expire güncellemesi ödemelerden önce (ya da bağımsız) çalışmalı:
      `markOrderPaid` süresi geçmiş hold'u zaten reddediyor.

## Orta

- [ ] **`reversePayment` her iptal hatasında iadeye düşüyor** (`src/services/order.ts:84`). Ağ
      hatası, timeout ya da JSON hatası (iptal aslında gerçekleşmiş olabilir) da iade denemesine yol
      açıyor. İadeye yalnızca iyzico "gün sonu geçti, iptal edilemez" dediğinde geçilmeli.
- [ ] **Reddedilen kartla aynı sayfada tekrar deneme cron'a görünmüyor**
      (`src/services/order.ts:143`). Deneme başarılı olup callback ve webhook kaybolursa ödeme
      `failed` kalır; cron yalnızca `pending` okuduğu için para iade edilmez. Cron, terk penceresi
      içindeki (`isPaymentAbandoned` değil) `failed` ödemeleri de okumalı.
- [ ] **`refundPayment` alanları eksik olabilir** (`src/lib/iyzico.ts:206`). Yalnızca
      `paymentId`, `price`, `currency` gönderiliyor; iyzico V2 iade `ip` ve `conversationId`
      isteyebilir. Sandbox'ta gün sonundan sonra iade denenerek doğrulanmalı.
- [ ] **Sipariş sayfası süren ödemeyi göstermiyor** (`src/app/orders/[orderId]/_components/order-summary/index.tsx`).
      Callback gelip iyzico sorgusu başarısız olunca misafir hâlâ "Öde" butonunu görüyor ve tekrar
      ödeyebiliyor; kartında kısa süre iki çekim görür. Son ödeme `pending` iken "Ödemeniz kontrol
      ediliyor" gibi bir durum gösterilmeli.

## Düşük

- [ ] **Cron'da N+1 okuma** (`src/services/order.ts:372`). `getPayments` yalnızca `providerRef`
      döndürüyor, `confirmPaymentService` her ödemeyi `getPayment` ile yeniden okuyor (100'e kadar
      fazladan sorgu). Ayrıca `getPaymentsService` etrafındaki `cache`, anahtarı her çağrıda yeni bir
      `Date` olduğu için hiçbir şeyi yeniden kullanmıyor; kaldırılabilir.
- [ ] **`updateOrders` iki ayrı filtreyi tek fonksiyonda dallandırıyor**
      (`src/dal/order/mutations.ts:95`). `backend.md` §5'e göre DAL fonksiyonu tek sorgu, mantıksız
      olmalı; iki ayrı fonksiyona bölünmeli (örn. `updateOrdersByUserEvent`, `expireOrders`).
