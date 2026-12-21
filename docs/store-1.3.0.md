# 1.3.0 mağaza metinleri (Tug & Tag)

Bu dosya kullanıcı onayına sunulacak. App Store için 11 dil (ad, alt başlık, tanıtım metni, açıklama, anahtar kelimeler, yenilikler), Google Play için 11 dil, 13 Play dil kodu (uygulama adı, kısa açıklama, tam açıklama, sürüm notları). Karakter sayıları bu metinlerden betikle sayıldı (`len`, Unicode karakter); sınırı aşan yok.

Özellik ve ürün adları oyunun kendi çevirileriyle aynı (`src/ui/locales`): Çantalar, durak, Büyük Kalkış, örtülü araç, Vinç / Sırala / +1 Rampa, Başlangıç Paketi, Reklamsız Paket ve diğer dillerdeki karşılıkları. Ton ve gerçekler `docs/store-listing.md` ve `docs/store-1.2.0.md` ile aynı çizgide: uydurma özellik ya da "en iyi" gibi iddia yok.

## Kararlar ve notlar

- **Ad (kullanıcı kararı):** Her dilde ve Play'de yalnızca **Tug & Tag**. App Store'da ad alınmışsa yedek ek önerileri (metinde değil): TR `Tug & Tag: Renk Bulmacası`, EN `Tug & Tag: Color Sort Puzzle`, DE `Tug & Tag: Farben-Puzzle`, FR `Tug & Tag : tri de couleurs`, ES `Tug & Tag: Puzle de colores`, PT `Tug & Tag: Jogo de cores`, IT `Tug & Tag: Puzzle colori`, RU `Tug & Tag: цветная головоломка`, JA `Tug & Tag：色分けパズル`, KO `Tug & Tag: 색깔 퍼즐`, ZH `Tug & Tag：颜色解谜`.
- **Arama kelimeleri (kullanıcı kararı):** Alt başlık ve anahtar kelimelerde insanların aradığı tür kelimeleri (renk sıralama, eşleştirme, araba, park, trafik, sıkışma, zeka, mantık ve dillerdeki karşılıkları); nesne adları ("valiz bulmacası", "airport luggage") yok. Anahtar kelimeler ad ve alt başlıktaki kelimeleri tekrarlamıyor (betik denetliyor). "baggage, luggage" (TR'de "valiz, bagaj") eski kullanıcılar için listenin sonunda; yer gerekirse önce bunlar çıkar.
- **Başka oyunların adları yok:** "Bus Jam", "Car Out", "Parking Jam 3D" gibi adlar hiçbir alanda geçmiyor (betik denetliyor); "parking" ve "jam" ayrı kelime olarak var.
- **Açıklamaların ilk cümlesi** tür kelimelerini doğal biçimde taşıyor (ör. EN "Sort colors and clear the car jam in this airport puzzle!"); Play kısa açıklaması da öyle. Doldurma yapılmadı.
- **Temalar ve iade:** "Yenilikler" ve Play sürüm notlarında temaların kaldırılması ve iade cümlesi yok (kullanıcı kararı). İade panelden hediye notuyla yapılacak.
- **Bölüm ve şehir sayısı yazılmadı:** 1.2.0 metninde "7 şehirde 150 bölüm" vardı (17 Aralık, canlı `levels.json`). Canlı panele erişimim yok, güncel sayıyı doğrulayamadım; açıklamalarda sayı yok. İstenirse gönderimden önce canlı `levels.json`'dan bakılıp eklenir.
- **Bilerek yazılmayanlar:** Kapalı efektler (panelden açılmamış iz, dokunma, kutlama efektleri), başlangıç paketinin fiyatı ve süresi (oyunda görünür).
- **İngilizce** U.S. yazımıyla (color).
- **Fransızca:** "? ! : ;" öncesindeki boşluklar bölünmez boşluk (oyundaki kuralla aynı).
- **Tanıtım metni** incelemesiz değişir; açıklama, anahtar kelimeler ve yenilikler yalnızca yeni sürümle.

## Karakter sayıları

### App Store

| Dil | Ad (30) | Alt başlık (30) | Tanıtım (170) | Anahtar kelimeler (100) | Açıklama (4000) | Yenilikler (4000) |
|---|---|---|---|---|---|---|
| Türkçe | 9 | 23 | 140 | 96 | 1285 | 364 |
| English | 9 | 27 | 152 | 83 | 1236 | 349 |
| Deutsch | 9 | 29 | 155 | 88 | 1407 | 383 |
| Français | 9 | 28 | 169 | 95 | 1478 | 439 |
| Español | 9 | 30 | 161 | 89 | 1422 | 439 |
| Português | 9 | 30 | 158 | 100 | 1402 | 410 |
| Italiano | 9 | 27 | 164 | 92 | 1406 | 405 |
| Русский | 9 | 26 | 150 | 86 | 1319 | 375 |
| 日本語 | 9 | 12 | 82 | 53 | 597 | 207 |
| 한국어 | 9 | 16 | 87 | 48 | 657 | 201 |
| 简体中文 | 9 | 11 | 54 | 46 | 448 | 139 |

### Google Play

| Dil | Uygulama adı (30) | Kısa açıklama (80) | Tam açıklama (4000) | Sürüm notları (500) |
|---|---|---|---|---|
| en-US | 9 | 79 | 1236 | 349 |
| tr-TR | 9 | 79 | 1285 | 364 |
| de-DE | 9 | 77 | 1407 | 383 |
| fr-FR | 9 | 78 | 1478 | 439 |
| es-ES | 9 | 74 | 1422 | 439 |
| es-419 | 9 | 74 | 1422 | 439 |
| pt-BR | 9 | 74 | 1402 | 410 |
| pt-PT | 9 | 76 | 1402 | 410 |
| it-IT | 9 | 69 | 1406 | 405 |
| ru-RU | 9 | 68 | 1319 | 375 |
| ja-JP | 9 | 24 | 597 | 207 |
| ko-KR | 9 | 31 | 657 | 201 |
| zh-CN | 9 | 18 | 448 | 139 |

App Store Connect dil eşlemesi: Fransızca, İspanyolca ve Portekizce metinler ikişer sayfaya (French + French (Canada), Spanish (Spain) + Spanish (Mexico), Portuguese (Brazil) + Portuguese (Portugal)) aynen yapıştırılır; toplam 14 sayfa.

## App Store

### Türkçe

App Store Connect: Turkish

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (23/30):** `Renk sıralama bulmacası`
- **Anahtar kelimeler (96/100):** `bulmaca,eşleştirme,araba,park,otopark,trafik,sıkışma,zeka,mantık,renkli,sırala,beyin,valiz,bagaj`
- **Tanıtım metni (140/170):**

```
Arabayı çek, valizi yükle! Sıkışan arabaları kurtar, her durağın çantasını tamamla. Yeni: örtülü araçlar, araç görünümleri ve bant stilleri.
```

**Açıklama (1285/4000):**

```
Renkleri sırala, sıkışan arabaları kurtar: havalimanında bir renk eşleştirme bulmacası!

Renkli valizler bantta dönüyor, aşağıdaki garajda arabalar sıkışmış bekliyor. Önü açık bir arabaya dokun: araba rampaya çıkar, aynı renkteki valizler hemen biner. Dolan araba uçağa gider. Rampalar sınırlı; hamleni planla, yoksa sıkışırsın!

• Baggage Belt artık Tug & Tag: yeni ad, yeni görünüm
• Duraklar: yol boyunca şehirden şehire git; her durak, ödülü iki katı Büyük Kalkış'la biter
• Çantalar: her durağın bir çantası var. Durağı bitir, etiketi çantana yapışsın; yıldızlarla kartpostalı tamamla; biten çanta jeton kazandırır
• Örtülü araçlar: önü açılana kadar rengi ve yönü gizli kalır
• Mağazada araç görünümleri, valiz desenleri, bant stilleri ve setler; bir görünümü almadan önce bir bölümde dene
• Günlük seri ve Günün bulmacası: her gün herkes aynı bulmacayı oynuyor
• Sınırlı süreli meydan okumalar; yardımsız geçince 2 kat jeton
• Bagaj trenleri, uzun ve çapraz arabalar, döner tablalar, kilitler, renkli bariyerler ve kapılar
• Vinç, Sırala ve +1 Rampa jokerleri
• Renk körleri için her renkte ayrı sembol
• İnternetsiz oynanabilir

Oyun ücretsizdir; isteğe bağlı uygulama içi satın alımlar ve reklamlar içerir. Reklamsız Paket bölüm aralarındaki reklamları kalıcı olarak kaldırır.
```

**Yenilikler (364/4000):**

```
Baggage Belt artık Tug & Tag!
• Yeni ad ve yepyeni görünüm
• Duraklar ve Çantalar: her durağın bir çantası var. Durağı bitir, etiketini al, kartpostalı yıldızlarla tamamla, jetonunu topla
• Örtülü araçlar sisli garajların yerini aldı
• Mağazada yeni araç görünümleri, valiz desenleri, bant stilleri ve setler
• Başlangıç Paketi: yeni oyunculara tek seferlik teklif
```

### English (U.S.), birincil dil

App Store Connect: English (U.S.)

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (27/30):** `Color sort & car jam puzzle`
- **Anahtar kelimeler (83/100):** `match,parking,traffic,brain,logic,unblock,escape,cars,relaxing,game,baggage,luggage`
- **Tanıtım metni (152/170):**

```
Tug carts, tag bags! Clear the jam, fill every cart with its color and collect a bag at each stop. New: covered vehicles, vehicle looks and belt styles.
```

**Açıklama (1236/4000):**

```
Sort colors and clear the car jam in this airport puzzle!

Colorful suitcases ride the belt while carts wait, jammed, in the garage below. Tap a cart with a clear way out: it drives up to a dock and every bag of its color hops on. Full carts head for the plane. Docks are limited, so plan your moves or you'll be stuck!

• Baggage Belt is now Tug & Tag, with a fresh new look
• Stops: travel city to city along the road; every stop ends with a double-reward Big Departure
• Bags: every stop has its own bag. Finish the stop for its label, spend stars on its postcard, and a finished bag pays coins
• Covered vehicles: their color and direction stay hidden until their way is clear
• Vehicle looks, bag patterns, belt styles and sets in the shop; try a look in a level before you buy it
• Daily streak and the Daily puzzle: the same puzzle for everyone, every day
• Limited-time challenges with double coins when you play without help
• Baggage trains, long and diagonal carts, turntables, locks, color barriers and gates
• Crane, Sort and +1 Dock jokers
• A symbol for every color, for color-blind players
• Play offline

Free to play; contains optional in-app purchases and ads. The No-Ads Pack removes the ads between levels for good.
```

**Yenilikler (349/4000):**

```
Baggage Belt is now Tug & Tag!
• A new name and a fresh new look
• Stops and Bags: every stop has a bag. Finish the stop for its label, fill its postcard with stars and collect your coins
• Covered vehicles replace the foggy garages
• New vehicle looks, bag patterns, belt styles and sets in the shop
• Starter Pack: a one-time offer for new players
```

### Deutsch

App Store Connect: German

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (29/30):** `Farbsortier-Puzzle & Autostau`
- **Anahtar kelimeler (88/100):** `farben,sortieren,rätsel,parken,stau,auto,verkehr,logik,denkspiel,knobeln,baggage,luggage`
- **Tanıtım metni (155/170):**

```
Wagen ziehen, Koffer taggen! Löse den Stau, belade jeden Wagen mit seiner Farbe und sammle an jedem Halt einen Koffer. Neu: abgedeckte Fahrzeuge und Looks.
```

**Açıklama (1407/4000):**

```
Farben sortieren und den Autostau lösen: ein Farbsortier-Puzzle am Flughafen!

Bunte Koffer fahren auf dem Band, während unten in der Garage die Wagen im Stau stehen. Tippe einen Wagen mit freiem Weg an: Er fährt an eine Rampe, und alle Koffer seiner Farbe steigen ein. Volle Wagen fahren zum Flugzeug. Die Rampen sind begrenzt, also plane deine Züge, sonst steckst du fest!

• Aus Baggage Belt wird Tug & Tag, mit frischem neuem Look
• Halte: Reise auf der Straße von Stadt zu Stadt; jeder Halt endet mit einem Großen Abflug mit doppelter Belohnung
• Koffer: Jeder Halt hat seinen eigenen Koffer. Schließe den Halt ab für sein Etikett, setze mit Sternen seine Postkarte zusammen, und ein fertiger Koffer bringt Münzen
• Abgedeckte Fahrzeuge: Farbe und Richtung bleiben verborgen, bis ihr Weg frei ist
• Fahrzeug-Looks, Koffermuster, Bandstile und Sets im Shop; probiere einen Look in einem Level, bevor du ihn kaufst
• Tagesserie und Tagesrätsel: jeden Tag dasselbe Rätsel für alle
• Zeitlich begrenzte Herausforderungen mit doppelten Münzen, wenn du ohne Hilfe spielst
• Gepäckzüge, lange und diagonale Wagen, Drehscheiben, Schlösser, Farbschranken und Tore
• Joker: Kran, Sortieren und +1 Rampe
• Ein Symbol für jede Farbe, für farbenblinde Spieler
• Offline spielbar

Kostenlos spielbar; enthält optionale In-App-Käufe und Werbung. Das Werbefrei-Paket entfernt die Werbung zwischen den Levels dauerhaft.
```

**Yenilikler (383/4000):**

```
Aus Baggage Belt wird Tug & Tag!
• Neuer Name und frischer neuer Look
• Halte und Koffer: Jeder Halt hat einen Koffer. Schließe den Halt ab für sein Etikett, fülle die Postkarte mit Sternen und hol dir deine Münzen
• Abgedeckte Fahrzeuge ersetzen die Nebelgaragen
• Neue Fahrzeug-Looks, Koffermuster, Bandstile und Sets im Shop
• Starterpaket: ein einmaliges Angebot für neue Spieler
```

### Français (French, French (Canada))

App Store Connect: French, French (Canada)

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (28/30):** `Puzzle tri couleur & parking`
- **Anahtar kelimeler (95/100):** `trier,couleurs,embouteillage,voiture,trafic,logique,réflexion,casse-tête,bloqué,baggage,luggage`
- **Tanıtım metni (169/170):**

```
Tire les chariots, étiquette les valises ! Débloque le garage, remplis chaque chariot de sa couleur et gagne un sac à chaque escale. Nouveau : véhicules bâchés et looks.
```

**Açıklama (1478/4000):**

```
Trie les couleurs et débloque l’embouteillage dans ce puzzle à l’aéroport !

Des valises colorées tournent sur le tapis pendant que les chariots attendent, coincés dans le garage. Touche un chariot dont la voie est libre : il monte à un quai et toutes les valises de sa couleur embarquent. Les chariots pleins partent vers l’avion. Les quais sont limités : prévois tes coups ou tu seras bloqué !

• Baggage Belt devient Tug & Tag, avec un tout nouveau look
• Escales : voyage de ville en ville le long de la route ; chaque escale se termine par un Grand Départ à récompense double
• Sacs : chaque escale a son sac. Termine l’escale pour son étiquette, complète sa carte postale avec tes étoiles, et un sac terminé rapporte des pièces
• Véhicules bâchés : leur couleur et leur direction restent cachées tant que leur voie n’est pas libre
• Looks de véhicules, motifs de valises, styles de tapis et sets dans la boutique ; essaie un look dans un niveau avant de l’acheter
• Série quotidienne et Puzzle du jour : le même puzzle pour tous, chaque jour
• Défis à durée limitée, pièces doublées si tu joues sans aide
• Trains de bagages, chariots longs et en diagonale, plaques tournantes, cadenas, barrières colorées et portails
• Jokers Grue, Trier et +1 Quai
• Un symbole pour chaque couleur, pour les joueurs daltoniens
• Jouable hors ligne

Gratuit ; contient des achats intégrés facultatifs et des publicités. Le Pack sans pub supprime définitivement les pubs entre les niveaux.
```

**Yenilikler (439/4000):**

```
Baggage Belt devient Tug & Tag !
• Un nouveau nom et un tout nouveau look
• Escales et Sacs : chaque escale a son sac. Termine l’escale pour son étiquette, complète la carte postale avec tes étoiles et récupère tes pièces
• Les véhicules bâchés remplacent les garages dans le brouillard
• Nouveaux looks de véhicules, motifs de valises, styles de tapis et sets dans la boutique
• Pack de départ : une offre unique pour les nouveaux joueurs
```

### Español (Spanish (Spain), Spanish (Mexico))

App Store Connect: Spanish (Spain), Spanish (Mexico)

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (30/30):** `Puzle ordenar colores y atasco`
- **Anahtar kelimeler (89/100):** `color,coches,parking,aparcar,tráfico,lógica,mente,rompecabezas,clasificar,baggage,luggage`
- **Tanıtım metni (161/170):**

```
¡Arrastra carritos, etiqueta maletas! Desatasca el garaje, llena cada carrito con su color y gana un bolso en cada parada. Nuevo: vehículos cubiertos y aspectos.
```

**Açıklama (1422/4000):**

```
¡Ordena colores y desatasca los coches en este puzle del aeropuerto!

Maletas de colores giran en la cinta mientras los carritos esperan atascados en el garaje. Toca un carrito con el camino libre: sube a una rampa y todas las maletas de su color se suben. Los carritos llenos van al avión. Las rampas son limitadas: ¡planea tus jugadas o te quedarás atascado!

• Baggage Belt ahora es Tug & Tag, con un aspecto totalmente nuevo
• Paradas: viaja de ciudad en ciudad por la carretera; cada parada termina con un Gran Despegue de premio doble
• Bolsos: cada parada tiene su bolso. Termina la parada para conseguir su etiqueta, completa su postal con estrellas y un bolso terminado da monedas
• Vehículos cubiertos: su color y su dirección quedan ocultos hasta que su camino está libre
• Aspectos de vehículos, estampados de maletas, estilos de cinta y sets en la tienda; prueba un aspecto en un nivel antes de comprarlo
• Racha diaria y Puzle del día: el mismo puzle para todos, cada día
• Desafíos por tiempo limitado, con monedas dobles si juegas sin ayuda
• Trenes de equipaje, carritos largos y en diagonal, plataformas giratorias, candados, barreras de color y puertas
• Comodines Grúa, Ordenar y +1 Rampa
• Un símbolo para cada color, para jugadores daltónicos
• Se puede jugar sin conexión

Gratis; incluye compras opcionales en la app y anuncios. El Pack sin anuncios elimina para siempre los anuncios entre niveles.
```

**Yenilikler (439/4000):**

```
¡Baggage Belt ahora es Tug & Tag!
• Un nombre nuevo y un aspecto totalmente nuevo
• Paradas y Bolsos: cada parada tiene su bolso. Termina la parada para conseguir su etiqueta, completa la postal con estrellas y cobra tus monedas
• Los vehículos cubiertos sustituyen a los garajes con niebla
• Nuevos aspectos de vehículos, estampados de maletas, estilos de cinta y sets en la tienda
• Pack de inicio: una oferta única para jugadores nuevos
```

### Português (Portuguese (Brazil), Portuguese (Portugal))

App Store Connect: Portuguese (Brazil), Portuguese (Portugal)

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (30/30):** `Jogo de ordenar cores e carros`
- **Anahtar kelimeler (100/100):** `quebra-cabeça,cor,estacionamento,trânsito,engarrafamento,lógica,raciocínio,organizar,baggage,luggage`
- **Tanıtım metni (158/170):**

```
Puxe carrinhos, etiquete malas! Desfaça o engarrafamento, encha cada carrinho com sua cor e ganhe uma bolsa em cada parada. Novo: veículos cobertos e visuais.
```

**Açıklama (1402/4000):**

```
Organize as cores e libere o trânsito neste quebra-cabeça no aeroporto!

Malas coloridas giram na esteira enquanto os carrinhos esperam presos na garagem. Toque em um carrinho com o caminho livre: ele sobe para uma rampa e todas as malas da sua cor embarcam. Carrinhos cheios vão para o avião. As rampas são limitadas: planeje suas jogadas ou você vai travar!

• Baggage Belt agora é Tug & Tag, com um visual novinho
• Paradas: viaje de cidade em cidade pela estrada; cada parada termina com uma Grande Partida de prêmio dobrado
• Bolsas: cada parada tem sua bolsa. Conclua a parada para ganhar a etiqueta, complete o cartão-postal com estrelas, e uma bolsa completa dá moedas
• Veículos cobertos: a cor e a direção ficam escondidas até o caminho ficar livre
• Visuais de veículos, estampas de malas, estilos de esteira e conjuntos na loja; experimente um visual em uma fase antes de comprar
• Sequência diária e Enigma do dia: o mesmo enigma para todos, todos os dias
• Desafios por tempo limitado, com moedas em dobro se você jogar sem ajuda
• Trens de bagagem, carrinhos longos e na diagonal, plataformas giratórias, cadeados, barreiras coloridas e portões
• Curingas Guindaste, Organizar e +1 Rampa
• Um símbolo para cada cor, para jogadores daltônicos
• Dá para jogar offline

Grátis; contém compras opcionais no app e anúncios. O Pacote sem anúncios remove para sempre os anúncios entre as fases.
```

**Yenilikler (410/4000):**

```
Baggage Belt agora é Tug & Tag!
• Nome novo e um visual novinho
• Paradas e Bolsas: cada parada tem uma bolsa. Conclua a parada para ganhar a etiqueta, complete o cartão-postal com estrelas e pegue suas moedas
• Os veículos cobertos substituem as garagens com neblina
• Novos visuais de veículos, estampas de malas, estilos de esteira e conjuntos na loja
• Pacote inicial: uma oferta única para novos jogadores
```

### Italiano

App Store Connect: Italian

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (27/30):** `Ordina colori, sblocca auto`
- **Anahtar kelimeler (92/100):** `puzzle,colore,parcheggio,traffico,ingorgo,logica,rompicapo,macchine,smistare,baggage,luggage`
- **Tanıtım metni (164/170):**

```
Traina i carrelli, etichetta le valigie! Sblocca il garage, riempi ogni carrello del suo colore e ottieni una borsa a ogni tappa. Novità: veicoli coperti e aspetti.
```

**Açıklama (1406/4000):**

```
Ordina i colori e sblocca il traffico in questo rompicapo in aeroporto!

Valigie colorate girano sul nastro mentre i carrelli aspettano bloccati nel garage. Tocca un carrello con la strada libera: sale su una rampa e tutte le valigie del suo colore salgono a bordo. I carrelli pieni partono verso l’aereo. Le rampe sono limitate: pianifica le mosse o resterai bloccato!

• Baggage Belt diventa Tug & Tag, con un aspetto tutto nuovo
• Tappe: viaggia di città in città lungo la strada; ogni tappa finisce con una Grande Partenza a premio doppio
• Borse: ogni tappa ha la sua borsa. Completa la tappa per la sua etichetta, finisci la cartolina con le stelle, e una borsa completa dà monete
• Veicoli coperti: colore e direzione restano nascosti finché la strada non è libera
• Aspetti dei veicoli, fantasie delle valigie, stili del nastro e set nel negozio; prova un aspetto in un livello prima di comprarlo
• Serie giornaliera e Puzzle del giorno: lo stesso puzzle per tutti, ogni giorno
• Sfide a tempo limitato, con monete doppie se giochi senza aiuti
• Treni bagagli, carrelli lunghi e in diagonale, piattaforme girevoli, lucchetti, barriere colorate e cancelli
• Jolly Gru, Ordina e +1 Rampa
• Un simbolo per ogni colore, per chi è daltonico
• Si gioca anche offline

Gratis; contiene acquisti in-app facoltativi e pubblicità. Il Pacchetto senza pubblicità rimuove per sempre la pubblicità tra i livelli.
```

**Yenilikler (405/4000):**

```
Baggage Belt diventa Tug & Tag!
• Nuovo nome e un aspetto tutto nuovo
• Tappe e Borse: ogni tappa ha una borsa. Completa la tappa per l’etichetta, riempi la cartolina con le stelle e incassa le monete
• I veicoli coperti sostituiscono i garage nella nebbia
• Nuovi aspetti dei veicoli, fantasie delle valigie, stili del nastro e set nel negozio
• Pacchetto iniziale: un’offerta unica per i nuovi giocatori
```

### Русский

App Store Connect: Russian

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (26/30):** `Сортировка цветов и пробки`
- **Anahtar kelimeler (86/100):** `головоломка,цвет,сортировать,парковка,машины,пробка,логика,мозг,трафик,baggage,luggage`
- **Tanıtım metni (150/170):**

```
Тяни тележки, вешай бирки! Разгрузи пробку, заполни каждую тележку её цветом и получи сумку на каждой остановке. Новое: машины под брезентом и облики.
```

**Açıklama (1319/4000):**

```
Сортируйте цвета и разгребайте пробки в этой головоломке в аэропорту!

Цветные чемоданы едут по ленте, а внизу в гараже стоят зажатые тележки. Нажмите на тележку со свободным путём: она подъедет к рампе, и все чемоданы её цвета сядут в неё. Полные тележки едут к самолёту. Рамп мало — планируйте ходы, иначе застрянете!

• Baggage Belt теперь Tug & Tag, с совершенно новым видом
• Остановки: путешествуйте по дороге из города в город; каждая остановка заканчивается Большим вылетом с двойной наградой
• Сумки: у каждой остановки своя сумка. Пройдите остановку ради бирки, соберите открытку за звёзды, а готовая сумка приносит монеты
• Машины под брезентом: их цвет и направление скрыты, пока путь не свободен
• Облики машин, узоры чемоданов, стили ленты и наборы в магазине; попробуйте облик в уровне перед покупкой
• Ежедневная серия и Головоломка дня: одна и та же головоломка для всех каждый день
• Испытания на время с двойными монетами, если играть без помощи
• Багажные поезда, длинные и диагональные тележки, поворотные круги, замки, цветные барьеры и ворота
• Джокеры: Кран, Сортировка и +1 рампа
• Свой символ для каждого цвета — для игроков с дальтонизмом
• Можно играть без интернета

Бесплатно; есть необязательные покупки в приложении и реклама. Набор «Без рекламы» навсегда убирает рекламу между уровнями.
```

**Yenilikler (375/4000):**

```
Baggage Belt теперь Tug & Tag!
• Новое название и совершенно новый вид
• Остановки и Сумки: у каждой остановки своя сумка. Пройдите остановку ради бирки, заполните открытку звёздами и заберите монеты
• Машины под брезентом заменили гаражи в тумане
• Новые облики машин, узоры чемоданов, стили ленты и наборы в магазине
• Стартовый набор: разовое предложение для новых игроков
```

### 日本語

App Store Connect: Japanese

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (12/30):** `色分けパズル＆駐車場脱出`
- **Anahtar kelimeler (53/100):** `色,仕分け,駐車,渋滞,車,脳トレ,ロジック,パーキング,整理,カジュアル,baggage,luggage`
- **Tanıtım metni (82/170):**

```
カートを引いて、バッグにタグを！渋滞をほどいて、カートを同じ色の荷物でいっぱいにし、スポットごとにバッグを集めよう。新登場：シートのクルマ、見た目、ベルトスタイル。
```

**Açıklama (597/4000):**

```
色をそろえて渋滞をほどく、空港の色分けパズル！

カラフルなスーツケースがベルトを回り、下のガレージではカートが詰まって待っています。前が空いているカートをタップすると、ランプに上がって同じ色の荷物が乗り込みます。満杯のカートは飛行機へ。ランプの数には限りがあるので、手順を考えないと詰まってしまいます！

• Baggage BeltはTug & Tagに生まれ変わり、見た目も一新
• スポット：道に沿って街から街へ。スポットの最後は報酬2倍のビッグフライト
• バッグ：スポットごとにバッグがあります。スポットをクリアしてタグを手に入れ、星でポストカードを完成させると、仕上がったバッグでコインがもらえます
• シートのクルマ：前が空くまで色も向きも隠れたまま
• ショップにクルマの見た目、バッグの柄、ベルトスタイル、セット。買う前にステージで試せます
• 毎日の連続記録と今日のパズル：毎日みんなが同じパズルに挑戦
• 期間限定チャレンジ：ヘルプなしでクリアするとコイン2倍
• 荷物トレイン、長いカート、斜めのカート、ターンテーブル、ロック、色のバリア、ゲート
• ジョーカー：クレーン、整理、ランプ+1
• 色覚の違いに配慮して、色ごとに記号を表示
• オフラインでも遊べます

基本プレイ無料。任意のアプリ内課金と広告があります。広告なしパックでレベル間の広告がずっと消えます。
```

**Yenilikler (207/4000):**

```
Baggage BeltはTug & Tagになりました！
• 新しい名前と、一新した見た目
• スポットとバッグ：スポットごとにバッグがあります。スポットをクリアしてタグを手に入れ、星でポストカードを完成させてコインを受け取ろう
• 霧のガレージはシートのクルマに変わりました
• ショップに新しいクルマの見た目、バッグの柄、ベルトスタイル、セット
• スターターパック：新しいプレイヤー向けの1回限りのオファー
```

### 한국어

App Store Connect: Korean

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (16/30):** `색깔 정렬 & 주차 탈출 퍼즐`
- **Anahtar kelimeler (48/100):** `색,분류,교통,자동차,차,두뇌,로직,막힘,정리,게임,캐주얼,baggage,luggage`
- **Tanıtım metni (87/170):**

```
카트를 끌고, 가방에 태그를! 막힌 카트를 풀고 같은 색 짐으로 가득 채운 뒤 정거장마다 가방을 모아 보세요. 새로운 것: 덮개 차량, 외형, 벨트 스타일.
```

**Açıklama (657/4000):**

```
색깔을 정렬하고 막힌 차를 빼내는 공항 퍼즐!

알록달록한 캐리어가 벨트 위를 돌고, 아래 차고에는 카트들이 꽉 막혀 기다리고 있어요. 앞이 빈 카트를 탭하면 램프로 올라가고 같은 색 짐이 모두 올라타요. 가득 찬 카트는 비행기로 출발해요. 램프는 한정되어 있으니 순서를 잘 생각하지 않으면 막혀 버려요!

• Baggage Belt가 Tug & Tag로 바뀌고 모습도 새로워졌어요
• 정거장: 길을 따라 도시에서 도시로 이동해요. 정거장의 마지막은 보상이 두 배인 빅 출발
• 가방: 정거장마다 가방이 있어요. 정거장을 마치면 태그를, 별로 엽서를 완성하면 코인을 받아요
• 덮개 차량: 앞이 빌 때까지 색과 방향이 가려져 있어요
• 상점의 차량 외형, 가방 무늬, 벨트 스타일, 세트. 사기 전에 레벨에서 써 볼 수 있어요
• 일일 연속 기록과 오늘의 퍼즐: 매일 모두가 같은 퍼즐을 풀어요
• 기간 한정 챌린지: 도움 없이 깨면 코인 2배
• 수하물 열차, 긴 카트와 대각선 카트, 회전판, 자물쇠, 색깔 차단기, 게이트
• 크레인, 정렬, 램프 +1 부스터
• 색각 이상 플레이어를 위해 색마다 다른 기호
• 오프라인으로도 즐길 수 있어요

무료로 즐길 수 있으며, 선택형 인앱 구매와 광고가 포함되어 있어요. 광고 제거 패키지는 레벨 사이 광고를 영구히 없애 줘요.
```

**Yenilikler (201/4000):**

```
Baggage Belt가 Tug & Tag가 되었어요!
• 새 이름과 완전히 새로워진 모습
• 정거장과 가방: 정거장마다 가방이 있어요. 정거장을 마쳐 태그를 받고, 별로 엽서를 채우고, 코인을 받아 가세요
• 안개 차고 대신 덮개 차량이 나와요
• 상점에 새로운 차량 외형, 가방 무늬, 벨트 스타일, 세트
• 스타터 팩: 새 플레이어를 위한 1회 한정 제안
```

### 简体中文

App Store Connect: Chinese (Simplified)

- **Ad (9/30):** `Tug & Tag`
- **Alt başlık (11/30):** `颜色排序与停车挪车解谜`
- **Anahtar kelimeler (46/100):** `分类,堵车,交通,汽车,益智,烧脑,逻辑,休闲,停车场,配对,baggage,luggage`
- **Tanıtım metni (54/170):**

```
拉车、挂牌！疏通拥堵，把同色行李装满每辆车，在每一站收集一个行李包。新内容：盖布车辆、车辆外观和传送带样式。
```

**Açıklama (448/4000):**

```
在机场按颜色分类、疏通堵车的益智解谜游戏！

彩色行李箱在传送带上转动，下方车库里的行李车挤成一团。点击前方畅通的车：它会开上装货位，同色的行李立刻上车。装满的车开往飞机。装货位有限，要想好步骤，不然就会卡住！

• Baggage Belt 更名为 Tug & Tag，外观焕然一新
• 站点：沿着道路从一座城市到另一座城市；每一站都以奖励翻倍的盛大起飞收尾
• 行李包：每一站都有自己的行李包。完成该站获得标签，用星星拼好明信片，完成的行李包会奖励金币
• 盖布车辆：在前方畅通之前，颜色和方向都被遮住
• 商店里有车辆外观、行李箱图案、传送带样式和套装；购买前可以在关卡里试用
• 每日连胜和每日谜题：每天所有人玩同一道谜题
• 限时挑战：不用帮助通关可得双倍金币
• 行李火车、长车和斜向车、转盘、锁、彩色栏杆和闸门
• 吊车、整理和装货位+1 道具
• 每种颜色都有专属符号，照顾色觉障碍玩家
• 可离线游玩

免费游戏；包含可选的应用内购买和广告。免广告礼包可永久去除关卡之间的广告。
```

**Yenilikler (139/4000):**

```
Baggage Belt 现在是 Tug & Tag！
• 新名字，全新外观
• 站点和行李包：每一站都有一个行李包。完成该站获得标签，用星星集满明信片，领取金币
• 盖布车辆取代了雾中车库
• 商店新增车辆外观、行李箱图案、传送带样式和套装
• 新手礼包：给新玩家的一次性优惠
```

## Google Play

Play Console → Ana mağaza girişi (en-US varsayılan, diğerleri çeviri) ve sürümün "Sürüm notları" alanı (`<en-US>…</en-US>`, `<tr-TR>…</tr-TR>` …). Tam açıklama o dilin App Store açıklamasıyla aynı (ilk cümle tür kelimeleriyle); sürüm notları App Store yenilikleriyle aynı, hepsi 500 sınırının altında. es-419 İspanyolca (es-ES) metni, pt-PT Portekizce (pt-BR) metni paylaşır; yalnız pt-PT kısa açıklamasında Avrupa yazımı ("liberte", "quebra-cabeças"). İstenirse pt-PT tam metni ayrıca Avrupa Portekizcesine uyarlanır.

Tüm sürüm notları tek blokta (Play'in "Sürüm notları" kutusuna olduğu gibi yapıştırılır):

```
<en-US>
Baggage Belt is now Tug & Tag!
• A new name and a fresh new look
• Stops and Bags: every stop has a bag. Finish the stop for its label, fill its postcard with stars and collect your coins
• Covered vehicles replace the foggy garages
• New vehicle looks, bag patterns, belt styles and sets in the shop
• Starter Pack: a one-time offer for new players
</en-US>
<tr-TR>
Baggage Belt artık Tug & Tag!
• Yeni ad ve yepyeni görünüm
• Duraklar ve Çantalar: her durağın bir çantası var. Durağı bitir, etiketini al, kartpostalı yıldızlarla tamamla, jetonunu topla
• Örtülü araçlar sisli garajların yerini aldı
• Mağazada yeni araç görünümleri, valiz desenleri, bant stilleri ve setler
• Başlangıç Paketi: yeni oyunculara tek seferlik teklif
</tr-TR>
<de-DE>
Aus Baggage Belt wird Tug & Tag!
• Neuer Name und frischer neuer Look
• Halte und Koffer: Jeder Halt hat einen Koffer. Schließe den Halt ab für sein Etikett, fülle die Postkarte mit Sternen und hol dir deine Münzen
• Abgedeckte Fahrzeuge ersetzen die Nebelgaragen
• Neue Fahrzeug-Looks, Koffermuster, Bandstile und Sets im Shop
• Starterpaket: ein einmaliges Angebot für neue Spieler
</de-DE>
<fr-FR>
Baggage Belt devient Tug & Tag !
• Un nouveau nom et un tout nouveau look
• Escales et Sacs : chaque escale a son sac. Termine l’escale pour son étiquette, complète la carte postale avec tes étoiles et récupère tes pièces
• Les véhicules bâchés remplacent les garages dans le brouillard
• Nouveaux looks de véhicules, motifs de valises, styles de tapis et sets dans la boutique
• Pack de départ : une offre unique pour les nouveaux joueurs
</fr-FR>
<es-ES>
¡Baggage Belt ahora es Tug & Tag!
• Un nombre nuevo y un aspecto totalmente nuevo
• Paradas y Bolsos: cada parada tiene su bolso. Termina la parada para conseguir su etiqueta, completa la postal con estrellas y cobra tus monedas
• Los vehículos cubiertos sustituyen a los garajes con niebla
• Nuevos aspectos de vehículos, estampados de maletas, estilos de cinta y sets en la tienda
• Pack de inicio: una oferta única para jugadores nuevos
</es-ES>
<es-419>
¡Baggage Belt ahora es Tug & Tag!
• Un nombre nuevo y un aspecto totalmente nuevo
• Paradas y Bolsos: cada parada tiene su bolso. Termina la parada para conseguir su etiqueta, completa la postal con estrellas y cobra tus monedas
• Los vehículos cubiertos sustituyen a los garajes con niebla
• Nuevos aspectos de vehículos, estampados de maletas, estilos de cinta y sets en la tienda
• Pack de inicio: una oferta única para jugadores nuevos
</es-419>
<pt-BR>
Baggage Belt agora é Tug & Tag!
• Nome novo e um visual novinho
• Paradas e Bolsas: cada parada tem uma bolsa. Conclua a parada para ganhar a etiqueta, complete o cartão-postal com estrelas e pegue suas moedas
• Os veículos cobertos substituem as garagens com neblina
• Novos visuais de veículos, estampas de malas, estilos de esteira e conjuntos na loja
• Pacote inicial: uma oferta única para novos jogadores
</pt-BR>
<pt-PT>
Baggage Belt agora é Tug & Tag!
• Nome novo e um visual novinho
• Paradas e Bolsas: cada parada tem uma bolsa. Conclua a parada para ganhar a etiqueta, complete o cartão-postal com estrelas e pegue suas moedas
• Os veículos cobertos substituem as garagens com neblina
• Novos visuais de veículos, estampas de malas, estilos de esteira e conjuntos na loja
• Pacote inicial: uma oferta única para novos jogadores
</pt-PT>
<it-IT>
Baggage Belt diventa Tug & Tag!
• Nuovo nome e un aspetto tutto nuovo
• Tappe e Borse: ogni tappa ha una borsa. Completa la tappa per l’etichetta, riempi la cartolina con le stelle e incassa le monete
• I veicoli coperti sostituiscono i garage nella nebbia
• Nuovi aspetti dei veicoli, fantasie delle valigie, stili del nastro e set nel negozio
• Pacchetto iniziale: un’offerta unica per i nuovi giocatori
</it-IT>
<ru-RU>
Baggage Belt теперь Tug & Tag!
• Новое название и совершенно новый вид
• Остановки и Сумки: у каждой остановки своя сумка. Пройдите остановку ради бирки, заполните открытку звёздами и заберите монеты
• Машины под брезентом заменили гаражи в тумане
• Новые облики машин, узоры чемоданов, стили ленты и наборы в магазине
• Стартовый набор: разовое предложение для новых игроков
</ru-RU>
<ja-JP>
Baggage BeltはTug & Tagになりました！
• 新しい名前と、一新した見た目
• スポットとバッグ：スポットごとにバッグがあります。スポットをクリアしてタグを手に入れ、星でポストカードを完成させてコインを受け取ろう
• 霧のガレージはシートのクルマに変わりました
• ショップに新しいクルマの見た目、バッグの柄、ベルトスタイル、セット
• スターターパック：新しいプレイヤー向けの1回限りのオファー
</ja-JP>
<ko-KR>
Baggage Belt가 Tug & Tag가 되었어요!
• 새 이름과 완전히 새로워진 모습
• 정거장과 가방: 정거장마다 가방이 있어요. 정거장을 마쳐 태그를 받고, 별로 엽서를 채우고, 코인을 받아 가세요
• 안개 차고 대신 덮개 차량이 나와요
• 상점에 새로운 차량 외형, 가방 무늬, 벨트 스타일, 세트
• 스타터 팩: 새 플레이어를 위한 1회 한정 제안
</ko-KR>
<zh-CN>
Baggage Belt 现在是 Tug & Tag！
• 新名字，全新外观
• 站点和行李包：每一站都有一个行李包。完成该站获得标签，用星星集满明信片，领取金币
• 盖布车辆取代了雾中车库
• 商店新增车辆外观、行李箱图案、传送带样式和套装
• 新手礼包：给新玩家的一次性优惠
</zh-CN>
```

### en-US

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (79/80):** `Color sort puzzle with a car jam: tap carts, fill them by color, clear the way.`

**Tam açıklama (1236/4000):**

```
Sort colors and clear the car jam in this airport puzzle!

Colorful suitcases ride the belt while carts wait, jammed, in the garage below. Tap a cart with a clear way out: it drives up to a dock and every bag of its color hops on. Full carts head for the plane. Docks are limited, so plan your moves or you'll be stuck!

• Baggage Belt is now Tug & Tag, with a fresh new look
• Stops: travel city to city along the road; every stop ends with a double-reward Big Departure
• Bags: every stop has its own bag. Finish the stop for its label, spend stars on its postcard, and a finished bag pays coins
• Covered vehicles: their color and direction stay hidden until their way is clear
• Vehicle looks, bag patterns, belt styles and sets in the shop; try a look in a level before you buy it
• Daily streak and the Daily puzzle: the same puzzle for everyone, every day
• Limited-time challenges with double coins when you play without help
• Baggage trains, long and diagonal carts, turntables, locks, color barriers and gates
• Crane, Sort and +1 Dock jokers
• A symbol for every color, for color-blind players
• Play offline

Free to play; contains optional in-app purchases and ads. The No-Ads Pack removes the ads between levels for good.
```

**Sürüm notları (349/500):** yukarıdaki blokta `<en-US>`.

### tr-TR

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (79/80):** `Renk sıralama ve araba sıkışması bulmacası: arabaları çıkar, renge göre doldur.`

**Tam açıklama (1285/4000):**

```
Renkleri sırala, sıkışan arabaları kurtar: havalimanında bir renk eşleştirme bulmacası!

Renkli valizler bantta dönüyor, aşağıdaki garajda arabalar sıkışmış bekliyor. Önü açık bir arabaya dokun: araba rampaya çıkar, aynı renkteki valizler hemen biner. Dolan araba uçağa gider. Rampalar sınırlı; hamleni planla, yoksa sıkışırsın!

• Baggage Belt artık Tug & Tag: yeni ad, yeni görünüm
• Duraklar: yol boyunca şehirden şehire git; her durak, ödülü iki katı Büyük Kalkış'la biter
• Çantalar: her durağın bir çantası var. Durağı bitir, etiketi çantana yapışsın; yıldızlarla kartpostalı tamamla; biten çanta jeton kazandırır
• Örtülü araçlar: önü açılana kadar rengi ve yönü gizli kalır
• Mağazada araç görünümleri, valiz desenleri, bant stilleri ve setler; bir görünümü almadan önce bir bölümde dene
• Günlük seri ve Günün bulmacası: her gün herkes aynı bulmacayı oynuyor
• Sınırlı süreli meydan okumalar; yardımsız geçince 2 kat jeton
• Bagaj trenleri, uzun ve çapraz arabalar, döner tablalar, kilitler, renkli bariyerler ve kapılar
• Vinç, Sırala ve +1 Rampa jokerleri
• Renk körleri için her renkte ayrı sembol
• İnternetsiz oynanabilir

Oyun ücretsizdir; isteğe bağlı uygulama içi satın alımlar ve reklamlar içerir. Reklamsız Paket bölüm aralarındaki reklamları kalıcı olarak kaldırır.
```

**Sürüm notları (364/500):** yukarıdaki blokta `<tr-TR>`.

### de-DE

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (77/80):** `Farben sortieren und den Autostau lösen: ein Farbsortier-Puzzle am Flughafen.`

**Tam açıklama (1407/4000):**

```
Farben sortieren und den Autostau lösen: ein Farbsortier-Puzzle am Flughafen!

Bunte Koffer fahren auf dem Band, während unten in der Garage die Wagen im Stau stehen. Tippe einen Wagen mit freiem Weg an: Er fährt an eine Rampe, und alle Koffer seiner Farbe steigen ein. Volle Wagen fahren zum Flugzeug. Die Rampen sind begrenzt, also plane deine Züge, sonst steckst du fest!

• Aus Baggage Belt wird Tug & Tag, mit frischem neuem Look
• Halte: Reise auf der Straße von Stadt zu Stadt; jeder Halt endet mit einem Großen Abflug mit doppelter Belohnung
• Koffer: Jeder Halt hat seinen eigenen Koffer. Schließe den Halt ab für sein Etikett, setze mit Sternen seine Postkarte zusammen, und ein fertiger Koffer bringt Münzen
• Abgedeckte Fahrzeuge: Farbe und Richtung bleiben verborgen, bis ihr Weg frei ist
• Fahrzeug-Looks, Koffermuster, Bandstile und Sets im Shop; probiere einen Look in einem Level, bevor du ihn kaufst
• Tagesserie und Tagesrätsel: jeden Tag dasselbe Rätsel für alle
• Zeitlich begrenzte Herausforderungen mit doppelten Münzen, wenn du ohne Hilfe spielst
• Gepäckzüge, lange und diagonale Wagen, Drehscheiben, Schlösser, Farbschranken und Tore
• Joker: Kran, Sortieren und +1 Rampe
• Ein Symbol für jede Farbe, für farbenblinde Spieler
• Offline spielbar

Kostenlos spielbar; enthält optionale In-App-Käufe und Werbung. Das Werbefrei-Paket entfernt die Werbung zwischen den Levels dauerhaft.
```

**Sürüm notları (383/500):** yukarıdaki blokta `<de-DE>`.

### fr-FR

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (78/80):** `Trie les couleurs et débloque les voitures dans ce puzzle de tri à l’aéroport.`

**Tam açıklama (1478/4000):**

```
Trie les couleurs et débloque l’embouteillage dans ce puzzle à l’aéroport !

Des valises colorées tournent sur le tapis pendant que les chariots attendent, coincés dans le garage. Touche un chariot dont la voie est libre : il monte à un quai et toutes les valises de sa couleur embarquent. Les chariots pleins partent vers l’avion. Les quais sont limités : prévois tes coups ou tu seras bloqué !

• Baggage Belt devient Tug & Tag, avec un tout nouveau look
• Escales : voyage de ville en ville le long de la route ; chaque escale se termine par un Grand Départ à récompense double
• Sacs : chaque escale a son sac. Termine l’escale pour son étiquette, complète sa carte postale avec tes étoiles, et un sac terminé rapporte des pièces
• Véhicules bâchés : leur couleur et leur direction restent cachées tant que leur voie n’est pas libre
• Looks de véhicules, motifs de valises, styles de tapis et sets dans la boutique ; essaie un look dans un niveau avant de l’acheter
• Série quotidienne et Puzzle du jour : le même puzzle pour tous, chaque jour
• Défis à durée limitée, pièces doublées si tu joues sans aide
• Trains de bagages, chariots longs et en diagonale, plaques tournantes, cadenas, barrières colorées et portails
• Jokers Grue, Trier et +1 Quai
• Un symbole pour chaque couleur, pour les joueurs daltoniens
• Jouable hors ligne

Gratuit ; contient des achats intégrés facultatifs et des publicités. Le Pack sans pub supprime définitivement les pubs entre les niveaux.
```

**Sürüm notları (439/500):** yukarıdaki blokta `<fr-FR>`.

### es-ES

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (74/80):** `Ordena colores y desatasca coches en este puzle de clasificar por colores.`

**Tam açıklama (1422/4000):**

```
¡Ordena colores y desatasca los coches en este puzle del aeropuerto!

Maletas de colores giran en la cinta mientras los carritos esperan atascados en el garaje. Toca un carrito con el camino libre: sube a una rampa y todas las maletas de su color se suben. Los carritos llenos van al avión. Las rampas son limitadas: ¡planea tus jugadas o te quedarás atascado!

• Baggage Belt ahora es Tug & Tag, con un aspecto totalmente nuevo
• Paradas: viaja de ciudad en ciudad por la carretera; cada parada termina con un Gran Despegue de premio doble
• Bolsos: cada parada tiene su bolso. Termina la parada para conseguir su etiqueta, completa su postal con estrellas y un bolso terminado da monedas
• Vehículos cubiertos: su color y su dirección quedan ocultos hasta que su camino está libre
• Aspectos de vehículos, estampados de maletas, estilos de cinta y sets en la tienda; prueba un aspecto en un nivel antes de comprarlo
• Racha diaria y Puzle del día: el mismo puzle para todos, cada día
• Desafíos por tiempo limitado, con monedas dobles si juegas sin ayuda
• Trenes de equipaje, carritos largos y en diagonal, plataformas giratorias, candados, barreras de color y puertas
• Comodines Grúa, Ordenar y +1 Rampa
• Un símbolo para cada color, para jugadores daltónicos
• Se puede jugar sin conexión

Gratis; incluye compras opcionales en la app y anuncios. El Pack sin anuncios elimina para siempre los anuncios entre niveles.
```

**Sürüm notları (439/500):** yukarıdaki blokta `<es-ES>`.

### es-419

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (74/80):** `Ordena colores y desatasca coches en este puzle de clasificar por colores.`

**Tam açıklama (1422/4000):** es-ES ile aynı.

**Sürüm notları (439/500):** yukarıdaki blokta `<es-419>`.

### pt-BR

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (74/80):** `Organize as cores e libere os carros neste quebra-cabeça de ordenar cores.`

**Tam açıklama (1402/4000):**

```
Organize as cores e libere o trânsito neste quebra-cabeça no aeroporto!

Malas coloridas giram na esteira enquanto os carrinhos esperam presos na garagem. Toque em um carrinho com o caminho livre: ele sobe para uma rampa e todas as malas da sua cor embarcam. Carrinhos cheios vão para o avião. As rampas são limitadas: planeje suas jogadas ou você vai travar!

• Baggage Belt agora é Tug & Tag, com um visual novinho
• Paradas: viaje de cidade em cidade pela estrada; cada parada termina com uma Grande Partida de prêmio dobrado
• Bolsas: cada parada tem sua bolsa. Conclua a parada para ganhar a etiqueta, complete o cartão-postal com estrelas, e uma bolsa completa dá moedas
• Veículos cobertos: a cor e a direção ficam escondidas até o caminho ficar livre
• Visuais de veículos, estampas de malas, estilos de esteira e conjuntos na loja; experimente um visual em uma fase antes de comprar
• Sequência diária e Enigma do dia: o mesmo enigma para todos, todos os dias
• Desafios por tempo limitado, com moedas em dobro se você jogar sem ajuda
• Trens de bagagem, carrinhos longos e na diagonal, plataformas giratórias, cadeados, barreiras coloridas e portões
• Curingas Guindaste, Organizar e +1 Rampa
• Um símbolo para cada cor, para jogadores daltônicos
• Dá para jogar offline

Grátis; contém compras opcionais no app e anúncios. O Pacote sem anúncios remove para sempre os anúncios entre as fases.
```

**Sürüm notları (410/500):** yukarıdaki blokta `<pt-BR>`.

### pt-PT

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (76/80):** `Organize as cores e liberte os carros neste quebra-cabeças de ordenar cores.`

**Tam açıklama (1402/4000):** pt-BR ile aynı.

**Sürüm notları (410/500):** yukarıdaki blokta `<pt-PT>`.

### it-IT

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (69/80):** `Ordina i colori e sblocca le auto in questo rompicapo di smistamento.`

**Tam açıklama (1406/4000):**

```
Ordina i colori e sblocca il traffico in questo rompicapo in aeroporto!

Valigie colorate girano sul nastro mentre i carrelli aspettano bloccati nel garage. Tocca un carrello con la strada libera: sale su una rampa e tutte le valigie del suo colore salgono a bordo. I carrelli pieni partono verso l’aereo. Le rampe sono limitate: pianifica le mosse o resterai bloccato!

• Baggage Belt diventa Tug & Tag, con un aspetto tutto nuovo
• Tappe: viaggia di città in città lungo la strada; ogni tappa finisce con una Grande Partenza a premio doppio
• Borse: ogni tappa ha la sua borsa. Completa la tappa per la sua etichetta, finisci la cartolina con le stelle, e una borsa completa dà monete
• Veicoli coperti: colore e direzione restano nascosti finché la strada non è libera
• Aspetti dei veicoli, fantasie delle valigie, stili del nastro e set nel negozio; prova un aspetto in un livello prima di comprarlo
• Serie giornaliera e Puzzle del giorno: lo stesso puzzle per tutti, ogni giorno
• Sfide a tempo limitato, con monete doppie se giochi senza aiuti
• Treni bagagli, carrelli lunghi e in diagonale, piattaforme girevoli, lucchetti, barriere colorate e cancelli
• Jolly Gru, Ordina e +1 Rampa
• Un simbolo per ogni colore, per chi è daltonico
• Si gioca anche offline

Gratis; contiene acquisti in-app facoltativi e pubblicità. Il Pacchetto senza pubblicità rimuove per sempre la pubblicità tra i livelli.
```

**Sürüm notları (405/500):** yukarıdaki blokta `<it-IT>`.

### ru-RU

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (68/80):** `Сортируйте цвета и разгребайте пробки в этой головоломке-сортировке.`

**Tam açıklama (1319/4000):**

```
Сортируйте цвета и разгребайте пробки в этой головоломке в аэропорту!

Цветные чемоданы едут по ленте, а внизу в гараже стоят зажатые тележки. Нажмите на тележку со свободным путём: она подъедет к рампе, и все чемоданы её цвета сядут в неё. Полные тележки едут к самолёту. Рамп мало — планируйте ходы, иначе застрянете!

• Baggage Belt теперь Tug & Tag, с совершенно новым видом
• Остановки: путешествуйте по дороге из города в город; каждая остановка заканчивается Большим вылетом с двойной наградой
• Сумки: у каждой остановки своя сумка. Пройдите остановку ради бирки, соберите открытку за звёзды, а готовая сумка приносит монеты
• Машины под брезентом: их цвет и направление скрыты, пока путь не свободен
• Облики машин, узоры чемоданов, стили ленты и наборы в магазине; попробуйте облик в уровне перед покупкой
• Ежедневная серия и Головоломка дня: одна и та же головоломка для всех каждый день
• Испытания на время с двойными монетами, если играть без помощи
• Багажные поезда, длинные и диагональные тележки, поворотные круги, замки, цветные барьеры и ворота
• Джокеры: Кран, Сортировка и +1 рампа
• Свой символ для каждого цвета — для игроков с дальтонизмом
• Можно играть без интернета

Бесплатно; есть необязательные покупки в приложении и реклама. Набор «Без рекламы» навсегда убирает рекламу между уровнями.
```

**Sürüm notları (375/500):** yukarıdaki blokta `<ru-RU>`.

### ja-JP

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (24/80):** `色をそろえて渋滞をほどく、色分け＆駐車場パズル。`

**Tam açıklama (597/4000):**

```
色をそろえて渋滞をほどく、空港の色分けパズル！

カラフルなスーツケースがベルトを回り、下のガレージではカートが詰まって待っています。前が空いているカートをタップすると、ランプに上がって同じ色の荷物が乗り込みます。満杯のカートは飛行機へ。ランプの数には限りがあるので、手順を考えないと詰まってしまいます！

• Baggage BeltはTug & Tagに生まれ変わり、見た目も一新
• スポット：道に沿って街から街へ。スポットの最後は報酬2倍のビッグフライト
• バッグ：スポットごとにバッグがあります。スポットをクリアしてタグを手に入れ、星でポストカードを完成させると、仕上がったバッグでコインがもらえます
• シートのクルマ：前が空くまで色も向きも隠れたまま
• ショップにクルマの見た目、バッグの柄、ベルトスタイル、セット。買う前にステージで試せます
• 毎日の連続記録と今日のパズル：毎日みんなが同じパズルに挑戦
• 期間限定チャレンジ：ヘルプなしでクリアするとコイン2倍
• 荷物トレイン、長いカート、斜めのカート、ターンテーブル、ロック、色のバリア、ゲート
• ジョーカー：クレーン、整理、ランプ+1
• 色覚の違いに配慮して、色ごとに記号を表示
• オフラインでも遊べます

基本プレイ無料。任意のアプリ内課金と広告があります。広告なしパックでレベル間の広告がずっと消えます。
```

**Sürüm notları (207/500):** yukarıdaki blokta `<ja-JP>`.

### ko-KR

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (31/80):** `색깔을 정렬하고 막힌 차를 빼내는 색깔 정렬 주차 퍼즐.`

**Tam açıklama (657/4000):**

```
색깔을 정렬하고 막힌 차를 빼내는 공항 퍼즐!

알록달록한 캐리어가 벨트 위를 돌고, 아래 차고에는 카트들이 꽉 막혀 기다리고 있어요. 앞이 빈 카트를 탭하면 램프로 올라가고 같은 색 짐이 모두 올라타요. 가득 찬 카트는 비행기로 출발해요. 램프는 한정되어 있으니 순서를 잘 생각하지 않으면 막혀 버려요!

• Baggage Belt가 Tug & Tag로 바뀌고 모습도 새로워졌어요
• 정거장: 길을 따라 도시에서 도시로 이동해요. 정거장의 마지막은 보상이 두 배인 빅 출발
• 가방: 정거장마다 가방이 있어요. 정거장을 마치면 태그를, 별로 엽서를 완성하면 코인을 받아요
• 덮개 차량: 앞이 빌 때까지 색과 방향이 가려져 있어요
• 상점의 차량 외형, 가방 무늬, 벨트 스타일, 세트. 사기 전에 레벨에서 써 볼 수 있어요
• 일일 연속 기록과 오늘의 퍼즐: 매일 모두가 같은 퍼즐을 풀어요
• 기간 한정 챌린지: 도움 없이 깨면 코인 2배
• 수하물 열차, 긴 카트와 대각선 카트, 회전판, 자물쇠, 색깔 차단기, 게이트
• 크레인, 정렬, 램프 +1 부스터
• 색각 이상 플레이어를 위해 색마다 다른 기호
• 오프라인으로도 즐길 수 있어요

무료로 즐길 수 있으며, 선택형 인앱 구매와 광고가 포함되어 있어요. 광고 제거 패키지는 레벨 사이 광고를 영구히 없애 줘요.
```

**Sürüm notları (201/500):** yukarıdaki blokta `<ko-KR>`.

### zh-CN

- **Uygulama adı (9/30):** `Tug & Tag`
- **Kısa açıklama (18/80):** `按颜色分类、疏通堵车的益智解谜游戏。`

**Tam açıklama (448/4000):**

```
在机场按颜色分类、疏通堵车的益智解谜游戏！

彩色行李箱在传送带上转动，下方车库里的行李车挤成一团。点击前方畅通的车：它会开上装货位，同色的行李立刻上车。装满的车开往飞机。装货位有限，要想好步骤，不然就会卡住！

• Baggage Belt 更名为 Tug & Tag，外观焕然一新
• 站点：沿着道路从一座城市到另一座城市；每一站都以奖励翻倍的盛大起飞收尾
• 行李包：每一站都有自己的行李包。完成该站获得标签，用星星拼好明信片，完成的行李包会奖励金币
• 盖布车辆：在前方畅通之前，颜色和方向都被遮住
• 商店里有车辆外观、行李箱图案、传送带样式和套装；购买前可以在关卡里试用
• 每日连胜和每日谜题：每天所有人玩同一道谜题
• 限时挑战：不用帮助通关可得双倍金币
• 行李火车、长车和斜向车、转盘、锁、彩色栏杆和闸门
• 吊车、整理和装货位+1 道具
• 每种颜色都有专属符号，照顾色觉障碍玩家
• 可离线游玩

免费游戏；包含可选的应用内购买和广告。免广告礼包可永久去除关卡之间的广告。
```

**Sürüm notları (139/500):** yukarıdaki blokta `<zh-CN>`.
