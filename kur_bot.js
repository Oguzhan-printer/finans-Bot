// --- BU ALANLARI DOLDURMAN GEREKİYOR ---
const TELEGRAM_TOKEN = "Enter Telegram Key"; 
const CHAT_ID_LIST = ["Enter Telegram Chat ID"]; 
const OER_APP_ID = "Enter Open Exchange Key"; 

// Kontrol Sıklığı (1 Saat = 3600 saniye, API limitini korumak için)
const KONTROL_SURESI = 3600; 


const API_URL = `https://openexchangerates.org/api/latest.json?app_id=${OER_APP_ID}&symbols=TRY,XAU,XAG,EUR`;

// Sabit
const ONS_TO_GRAM_CONVERSION = 31.1034768;

// Fiyatları saklayacak hafıza (Ons USD, Gram TL, Dolar TL, Euro TL)
let oncekiFiyatlar = {
  dolar_satis: 0.0, euro_satis: 0.0, gram_altin_tl: 0.0,
  gram_gumus_tl: 0.0, ons_altin_usd_satis: 0.0, ons_gumus_usd_satis: 0.0
};


function mesajGonder(mesaj) {
  const telegramUrl = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
  for (let i = 0; i < CHAT_ID_LIST.length; i++) {
    const chatId = CHAT_ID_LIST[i];
    const payload = { chat_id: chatId, text: mesaj, parse_mode: "HTML" }; 
    const options = { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true };
    try {
      const response = UrlFetchApp.fetch(telegramUrl, options);
      Logger.log(`Mesaj ${chatId} ID'li kullanıcıya gönderildi. Yanıt: ${response.getResponseCode()}`);
    } catch (e) {
      Logger.log(`Mesaj gönderirken hata (ID: ${chatId}): ${e}`);
    }
  }
}

// --- Fiyatları OER API'dan Alma Fonksiyonu ---
function fiyatlariAl() {
  try {
    // Whitelist'teki API'a bağlan
    const response = UrlFetchApp.fetch(API_URL, { muteHttpExceptions: true });
    const responseCode = response.getResponseCode();
    const contentText = response.getContentText();
    
    if (responseCode !== 200) { Logger.log(`API Hatası! Kod: ${responseCode}`); return null; }
    const data = JSON.parse(contentText);
    if (!data || !data.rates) { Logger.log("API yanıtında 'rates' bulunamadı."); return null; }
    
    const rates = data.rates;
    // --- Kurları Çek ---
    const usd_tl_kuru = rates['TRY'];
    const euro_tl_fiyati = (1 / rates['EUR']) * usd_tl_kuru; // Hesapla
    const usd_ons_altin_kuru = rates['XAU'];
    const usd_ons_gumus_kuru = rates['XAG'];

    // --- Fiyatları Hesapla ---
    const dolar_tl_fiyati = usd_tl_kuru;
    const ons_altin_fiyat_usd = 1 / usd_ons_altin_kuru;
    const ons_gumus_fiyat_usd = 1 / usd_ons_gumus_kuru;
    
    const ons_altin_fiyat_tl = ons_altin_fiyat_usd * usd_tl_kuru;
    const gram_altin_fiyat_tl = ons_altin_fiyat_tl / ONS_TO_GRAM_CONVERSION;
    const ons_gumus_fiyat_tl = ons_gumus_fiyat_usd * usd_tl_kuru;
    const gram_gumus_fiyat_tl = ons_gumus_fiyat_tl / ONS_TO_GRAM_CONVERSION;
    
    // Değerleri yuvarla ve döndür
    return { 
      dolar_satis: parseFloat(dolar_tl_fiyati.toFixed(4)), 
      euro_satis: parseFloat(euro_tl_fiyati.toFixed(4)), 
      ons_altin_usd_satis: parseFloat(ons_altin_fiyat_usd.toFixed(2)),
      ons_gumus_usd_satis: parseFloat(ons_gumus_fiyat_usd.toFixed(2)),
      gram_altin_tl: parseFloat(gram_altin_fiyat_tl.toFixed(2)),
      gram_gumus_tl: parseFloat(gram_gumus_fiyat_tl.toFixed(2))
    };
  } catch (e) {
    Logger.log(`Fiyat alırken kritik hata: ${e}`);
    return null; 
  }
}

// --- Durum Metnini Oluşturan Yardımcı Fonksiyon (HTML'li - Aynı) ---
function getDurumStr(yeni, eski, birim) {
  if (eski === null || yeni === null || isNaN(yeni) || isNaN(eski) || eski == 0.0) return "<i>Veri Yok</i>"; 
  const farkLimit = (birim === "TL") ? 0.01 : 0.05; 
  if (Math.abs(yeni - eski) < farkLimit) { return "DEĞİŞMEDİ ➖"; } 
  else if (yeni > eski) { return `ARTTI 📈 <i>(${birim} Önceki: ${eski !== null ? eski : 'N/A'})</i>`; } 
  else { return `AZALDI 📉 <i>(${birim} Önceki: ${eski !== null ? eski : 'N/A'})</i>`; }
}

// --- ANA FONKSİYON (Tetikleyici ile çalışacak olan) ---
function checkPricesAndReport() {
  Logger.log("OER Kontrolü Başlıyor...");
  const scriptProperties = PropertiesService.getScriptProperties();
  const oncekiFiyatlarStr = scriptProperties.getProperty('oncekiFiyatlar');
  if (oncekiFiyatlarStr) { try { oncekiFiyatlar = JSON.parse(oncekiFiyatlarStr); } catch (e) { Logger.log("Önceki fiyatlar parse edilemedi."); } }
  
  if (!oncekiFiyatlar || oncekiFiyatlar.dolar_satis === 0.0) { 
     Logger.log("Önceki fiyat bulunamadı veya sıfır. İlk çalıştırma raporu atlanıyor."); 
     const ilkFiyatlar = fiyatlariAl(); 
     if (ilkFiyatlar) { scriptProperties.setProperty('oncekiFiyatlar', JSON.stringify(ilkFiyatlar)); Logger.log("İlk fiyatlar hafızaya kaydedildi."); } 
     else { mesajGonder("<b>Bot başlatılamıyor</b>, API anahtarınızı kontrol edin."); } 
     return; 
  }

  const yeniFiyatlar = fiyatlariAl();

  if (yeniFiyatlar) {
    const dolar_durum_str = getDurumStr(yeniFiyatlar.dolar_satis, oncekiFiyatlar.dolar_satis, "TL");
    const euro_durum_str = getDurumStr(yeniFiyatlar.euro_satis, oncekiFiyatlar.euro_satis, "TL");
    const gram_altin_durum_str = getDurumStr(yeniFiyatlar.gram_altin_tl, oncekiFiyatlar.gram_altin_tl, "TL");
    const gram_gumus_durum_str = getDurumStr(yeniFiyatlar.gram_gumus_tl, oncekiFiyatlar.gram_gumus_tl, "TL");
    const ons_altin_durum_str = getDurumStr(yeniFiyatlar.ons_altin_usd_satis, oncekiFiyatlar.ons_altin_usd_satis, "USD"); 
    const ons_gumus_durum_str = getDurumStr(yeniFiyatlar.ons_gumus_usd_satis, oncekiFiyatlar.ons_gumus_usd_satis, "USD"); 

    Logger.log("HTML Rapor oluşturuluyor ve gönderiliyor...");
    const mesaj = 
        `<b>🔔 Saatlik Fiyat Raporu (OER) 🔔</b>\n\n` + 
        `<b>Dolar:</b> <code>${yeniFiyatlar.dolar_satis} TL</code>\n` + `Durum: ${dolar_durum_str}\n\n` +
        `<b>Euro:</b> <code>${yeniFiyatlar.euro_satis} TL</code>\n` + `Durum: ${euro_durum_str}\n\n` +
        `<b>GRAM Altın:</b> <code>${yeniFiyatlar.gram_altin_tl} TL</code>\n` + `Durum: ${gram_altin_durum_str}\n\n` +
        `<b>GRAM Gümüş:</b> <code>${yeniFiyatlar.gram_gumus_tl} TL</code>\n` + `Durum: ${gram_gumus_durum_str}\n\n` +
        `--- <i>(Ons Fiyatları USD)</i> ---\n` + 
        `<b>ONS Altın:</b> <code>${yeniFiyatlar.ons_altin_usd_satis} USD</code>\n` + `Durum: ${ons_altin_durum_str}\n\n` +                   
        `<b>ONS Gümüş:</b> <code>${yeniFiyatlar.ons_gumus_usd_satis} USD</code>\n` + `Durum: ${ons_gumus_durum_str}`;                         
    mesajGonder(mesaj);
    
    // Yeni fiyatları hafızaya kaydet
    scriptProperties.setProperty('oncekiFiyatlar', JSON.stringify(yeniFiyatlar));
    Logger.log("Yeni fiyatlar hafızaya kaydedildi.");
  } else {
    Logger.log("API'dan fiyatlar çekilemedi, bu döngüde rapor gönderilmedi.");
  }
  Logger.log("OER Kontrolü tamamlandı.");
}


// --- İLK KURULUM FONKSİYONU ---
function initialSetup() {
  Logger.log("İlk kurulum başlıyor...");
  PropertiesService.getScriptProperties().deleteProperty('oncekiFiyatlar');
  Logger.log("Önceki fiyat hafızası temizlendi.");
  const ilkFiyatlar = fiyatlariAl();
  if (ilkFiyatlar) {
    PropertiesService.getScriptProperties().setProperty('oncekiFiyatlar', JSON.stringify(ilkFiyatlar));
    Logger.log("İlk fiyatlar hafızaya kaydedildi.");
    const mesaj = 
             `<b>Bot Başlatıldı (Google Apps Script - OER)</b>.\n` + 
             `<i>Kontrol Aralığı: 1 Saat</i>\n`+
             `<i>(İlk rapor bir sonraki tetiklemede gelecek)</i>\n\n` +
             `<b>Dolar:</b> <code>${ilkFiyatlar.dolar_satis} TL</code>\n` +
             `<b>Euro:</b> <code>${ilkFiyatlar.euro_satis} TL</code>\n` +
             `<b>GRAM Altın:</b> <code>${ilkFiyatlar.gram_altin_tl} TL</code>\n` +
             `<b>GRAM Gümüş:</b> <code>${ilkFiyatlar.gram_gumus_tl} TL</code>\n\n` +
             `<b>ONS Altın:</b> <code>${ilkFiyatlar.ons_altin_usd_satis} USD</code>\n` + 
             `<b>ONS Gümüş:</b> <code>${ilkFiyatlar.ons_gumus_usd_satis} USD</code>`;   
    mesajGonder(mesaj);
    Logger.log("İlk kurulum mesajı gönderildi.");
  } else {
    Logger.log("İlk kurulum başarısız! OER API'dan veri alınamadı.");
    mesajGonder("<b>Bot başlatılamadı!</b> OER API anahtarını kontrol et.");
  }
}