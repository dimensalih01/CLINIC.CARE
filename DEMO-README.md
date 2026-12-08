# Clinic Care Demo – Çalıştırma

## 1) Başlat
```
dotnet build
dotnet run
```
Tarayıcı: http://localhost:5281  (açılış sayfasında 3 bağlantı var)

İlk açılışta veritabanı boşsa 3 sahte doktor + örnek randevular otomatik eklenir.
Doktor demo girişi: `demo@clinic.com` / `Demo1234`

## 2) Linki paylaş (geçici tünel)
Uygulama çalışırken başka bir terminalde:
```
cloudflared tunnel --url http://localhost:5281
```
Çıkan `https://....trycloudflare.com` adresini paylaş. (Bilgisayarın açık olmalı.)

## 3) Admin sayfasını kilitle / aç
`appsettings.json`:
```
"AdminProtection": { "Enabled": false, "Password": "ChangeThisPassword" }
```
- `false` → admin sayfası herkese açık (deneme dönemi)
- `true`  → şifre ister. Önce `Password` değerini değiştir, sonra uygulamayı yeniden başlat.

Dosyaya dokunmadan ortam değişkeniyle de olur:
```
AdminProtection__Enabled=true
AdminProtection__Password=benim-sifrem
```

## 4) Demo verisini sıfırla
Biri her şeyi bozarsa (admin yetkisi gerekir, koruma kapalıysa gerekmez):
`POST /api/admin/reset`  (VisitsApi.http içinde hazır örnek var)
