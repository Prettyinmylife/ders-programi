# ders-programi

Derslerini ve şubelerini yazınca çakışmayan bütün haftalık programları bulan sayfa.

**[prettyinmylife.github.io/ders-programi](https://prettyinmylife.github.io/ders-programi/)**

![Ders listesi ve bulunan haftalık program](docs/ekran.png)

Altı ders ve her birinin iki üç şubesi varken elle denenecek yüzlerce birleşim çıkıyor. Burada saatler okulun
listesindeki gibi yazılıyor (`Pzt 09:00-11:50, Çar 13:00-13:50`), sayfa çakışmayanları bulup sıralıyor.

- Ders listesini Excel'den kopyalayıp toplu yapıştırabilirsin. Okunamayan satırlar ayrıca gösterilir.
- Boş kalmasını istediğin günü, en erken ders saatini ve neyin önce geldiğini (az gün, az boşluk) seçebilirsin.
- Şubesi baştan belli olan dersi sabitleyebilirsin; diğer şubeleri silmen gerekmez.
- Dersler sığmıyorsa hangilerinin birlikte alınamadığını söyler.
- Listeyi bağlantı olarak paylaşabilir, programı yazdırabilir ya da takvim uygulamasına (`.ics`) aktarabilirsin.
- Sunucu yok. Dersler tarayıcıda saklanır, bağlantıdaki veri de adresin `#` işaretinden sonraki kısmındadır;
  o kısım sunucuya gönderilmez.

## Nasıl çalışıyor

`src/lib/solver.ts` geri izlemeli arama yapar. En az şubesi olan dersten başlar. Bir şube seçilince onunla çakışan
şubeler kapanır; bir dersin açık şubesi kalmadıysa o dal hemen bırakılır.

Programlar puan toplanarak değil, sırayla karşılaştırılır: önce boş kalması istenen günler, sonra erken başlayan
günler, sonra seçilen öncelik. Böylece birkaç dakika daha az boşluk için boş gün feda edilmez.

Hiç program çıkmıyorsa dersler tek tek çıkarılıp denenir; geriye yalnız çakışmaya sebep olan grup kalır.

8 ders ve ders başına 6 şubeyle 105.727 geçerli programın taranması yaklaşık 70 ms sürdü. Arama 200.000 programda
durur; o zaman sayfa "en az" diye yazar, daha iyi bir program bulunmamış olabilir.

## Testler

Çözücü, 400 rastgele ders listesinde bütün birleşimleri tek tek deneyen basit bir yöntemle karşılaştırılıyor;
ikisi aynı sayıda program bulmak zorunda.

```
npm install
npm run dev
npm test
```

## Lisans

MIT
