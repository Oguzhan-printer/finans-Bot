

-----

# Google Apps Script - Telegram Finans Botu (OER)

Bu proje, **Google Apps Script (GAS)** üzerinde çalışan sunucusuz bir bottur. [Open Exchange Rates (OER)](https://openexchangerates.org/) API'sinden aldığı canlı döviz ve emtia (altın, gümüş) fiyatlarını periyodik olarak kontrol eder.

Fiyatlarda bir önceki kontrolle karşılaştırıldığında yaşanan değişimi (artış, azalış veya sabit kalma) belirleyerek, bu durumu bir Telegram kanalına veya grubuna `HTML` formatında zengin bir rapor olarak gönderir.

## 🤖 Örnek Bot Mesajı

Botun Telegram'a göndereceği rapor formatı aşağıdaki gibidir:

> **🔔 Saatlik Fiyat Raporu (OER) 🔔**
>
> **Dolar:** `35.1234 TL`
> Durum: ARTTI 📈 *(*TL* Önceki: 35.1000)*
>
> **Euro:** `38.4567 TL`
> Durum: AZALDI 📉 *(*TL* Önceki: 38.5000)*
>
> **GRAM Altın:** `2450.50 TL`
> Durum: DEĞİŞMEDİ ➖
>
> **GRAM Gümüş:** `22.80 TL`
> Durum: ARTTI 📈 *(*TL* Önceki: 22.75)*
>
> \--- *(Ons Fiyatları USD)* ---
> **ONS Altın:** `2300.00 USD`
> Durum: DEĞİŞMEDİ ➖
>
> **ONS Gümüş:** `28.50 USD`
> Durum: ARTTI 📈 *(*USD* Önceki: 28.45)*

## ✨ Temel Özellikler

  * **Sunucusuz Çalışma:** Harici bir sunucuya veya hosting'e gerek duymadan Google'ın altyapısında çalışır.
  * **Periyodik Takip:** Google Apps Script Tetikleyicileri sayesinde (örn: her saat başı) otomatik olarak çalışır.
  * **Durum Hafızası:** `PropertiesService` kullanarak bir önceki fiyatları hafızada tutar ve yeni fiyatlarla karşılaştırır.
  * **Zengin Bildirim:** Telegram'a `HTML` formatında, emojili ve `<code>` etiketleriyle biçimlendirilmiş, okunması kolay raporlar gönderir.
  * **Detaylı Hesaplama:** Sadece Dolar/TL değil, aynı zamanda çapraz kur (Euro/TL) ve Ons fiyatlarından Gram (TL) fiyatlarını (Altın/Gümüş) hesaplar.
  * **Kolay Kurulum:** Sadece 3 adet API anahtarını girip tetikleyiciyi kurmanız yeterlidir.

## ⚙️ Nasıl Çalışır?

1.  **Tetikleyici:** Belirlenen zaman aralığında (örn: her saat) Google Apps Script tetikleyicisi `checkPricesAndReport` fonksiyonunu çalıştırır.
2.  **Hafıza Okuma:** `PropertiesService` üzerinden bir önceki çalıştırmada kaydedilen `oncekiFiyatlar` verisini okur.
3.  **API Çağrısı:** `fiyatlariAl` fonksiyonu, `UrlFetchApp` kullanarak Open Exchange Rates (OER) API'sinden `TRY`, `EUR`, `XAU` (Altın) ve `XAG` (Gümüş) paritelerinin USD bazlı güncel verilerini çeker.
4.  **Hesaplama:**
      * Ons Altın/Gümüş fiyatlarını USD cinsinden hesaplar.
      * Bu Ons fiyatlarını ve Dolar/TL kurunu kullanarak Gram Altın/Gümüş fiyatlarını TL cinsinden hesaplar.
      * Euro/TL çapraz kurunu hesaplar.
5.  **Karşılaştırma:** `getDurumStr` fonksiyonu, yeni fiyatlar ile hafızadaki eski fiyatları karşılaştırarak her bir parite için "ARTTI 📈", "AZALDI 📉" veya "DEĞİŞMEDİ ➖" durum metnini oluşturur.
6.  **Raporlama:** `mesajGonder` fonksiyonu, hazırlanan HTML formatlı raporu Telegram Bot API aracılığıyla belirlediğiniz `CHAT_ID_LIST`'e gönderir.
7.  **Hafıza Yazma:** `PropertiesService`'e o anki `yeniFiyatlar` verisini kaydeder, böylece bir sonraki çalıştırmada bu veriler "eski fiyat" olur.

## 🚀 Kurulum Adımları

Botu çalıştırmak için aşağıdaki 5 adımı izleyin:

### 1\. Gereksinimler

Başlamadan önce elinizde 3 adet bilgi olmalıdır:

1.  **Telegram Bot Token:**
      * Telegram'da [BotFather](https://t.me/BotFather) ile konuşun.
      * `/newbot` komutuyla yeni bir bot oluşturun.
      * BotFather'ın size verdiği API token'ını  kopyalayın.
2.  **Telegram Chat ID:**
      * Botun mesaj göndereceği grubu veya kanalı oluşturun.
      * Botunuzu bu gruba/kanala **yönetici** olarak ekleyin.
      * Grup/Kanal ID'nizi öğrenin (örn: `@userinfobot` gibi botlar kullanabilirsiniz).
      * *Not: Grup ID'leri genellikle `-` (eksi) işaretiyle başlar .*
3.  **Open Exchange Rates (OER) App ID:**
      * [openexchangerates.org](https://openexchangerates.org/) adresine gidin ve **"Free Plan"** (Ücretsiz Plan) ile bir hesap oluşturun.
      * Giriş yaptıktan sonra "App IDs" bölümünden API anahtarınızı (`app_id`) kopyalayın.

### 2\. Google Apps Script Projesi Oluşturma

1.  [script.google.com](https://script.google.com/) adresine gidin ve "Yeni Proje" oluşturun.
2.  Proje adını (örn: "Telegram Finans Botu") olarak değiştirin.
3.  Editördeki `Kod.gs` dosyasının içeriğini, bu reponun ana `.gs` dosyasındaki kodun tamamıyla değiştirin.

### 3\. Konfigürasyon (API Anahtarlarını Girme)

Kodun en üstündeki alanları kendi bilgilerinizle doldurun:

```javascript
// --- BU ALANLARI DOLDURMAN GEREKİYOR ---
const TELEGRAM_TOKEN = "BURAYA_TELEGRAM_TOKEN_GIRIN";
const CHAT_ID_LIST = ["-"]; // BURAYA CHAT_ID_GIRIN
const OER_APP_ID = "BURAYA_OER_APP_ID_GIRIN";
```

### 4\. İlk Kurulum Fonksiyonunu Çalıştırma

Botun hafızasını (PropertiesService) başlatmak için `initialSetup` fonksiyonunu bir kez çalıştırmanız gerekir.

1.  Apps Script editöründe, üstteki menüden (fonksiyon seçme alanı) `initialSetup` fonksiyonunu seçin.
2.  "▶ **Çalıştır**" (Run) düğmesine tıklayın.
3.  Google sizden bazı izinler isteyecektir (harici URL'lere bağlanma, script özelliklerini yönetme vb.). "İzinleri Gözden Geçir" (Review Permissions) diyerek kendi Google hesabınızı seçin ve "İzin Ver" (Allow) diyerek onaylayın.
4.  İşlem başarılı olursa, Telegram botunuz belirlediğiniz kanala "Bot Başlatıldı" mesajını göndermelidir. Bu, API anahtarlarınızın doğru çalıştığını teyit eder.

### 5\. Zamanlayıcıyı (Tetikleyici) Ayarlama

Botun sizin belirlediğiniz aralıklarla (örn: her saat) otomatik çalışması için bir tetikleyici kurmanız gerekir.

1.  Sol taraftaki menüden "Tetikleyiciler" (⏰ Simgesi) bölümüne gidin.
2.  Sağ alttaki "**+ Tetikleyici Ekle**" (Add Trigger) butonuna tıklayın.
3.  Açılan pencerede aşağıdaki ayarları yapın:
      * **Çalıştırılacak işlev:** `checkPricesAndReport`
      * **Dağıtım seçin:** `Baş`
      * **Etkinlik kaynağını seçin:** `Zaman odaklı`
      * **Zamanlayıcı türünü seçin:** `Saatlik zamanlayıcı`
      * **Saati seçin:** `Her saat`
      * *Not: `KONTROL_SURESI` değişkenini kodda değiştirirseniz, buradaki ayarı da ona uygun (örn: "Dakika zamanlayıcı" -\> "Her 30 dakikada bir") seçmeniz gerekir.*
4.  "**Kaydet**" (Save) düğmesine tıklayın.

**İşte bu kadar\!** Botunuz artık sunucusuz olarak çalışıyor ve belirlediğiniz aralıkta fiyatları kontrol edip Telegram grubunuza rapor gönderecek.
