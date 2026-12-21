# Mağaza sayfası metinleri (1.1.0 ve 1.2.0, Baggage Belt)

*Arşiv: Baggage Belt dönemi mağaza sayfası metinleri (1.1.0 Yenilikler, 1.2.0'da değişen alanlar). Güncel metinler `docs/magaza/metinler.md`.*

Oyunun adı her dilde **Baggage Belt**. App Store Connect'te **birincil dil İngilizce** seçilmeli: mağaza sayfası çevirisi olmayan ülkelerde İngilizce sayfa görünür. Oyunun kendisi de telefonun dili desteklenmiyorsa İngilizce açılır. Alt başlık ve açıklamalar dile göre değişir.

Göndermeden önce adın App Store'da boş olduğunu kontrol et. Ad, alt başlık ve anahtar kelimelerde başka oyunların adını kullanma (Yönerge 2.3.7).

## 1.2.0'da değişen alanlar

App Store Connect → 1.2.0 sürüm sayfası → sağ üstteki dil menüsü. **11 dilin hepsinde** (Fransızca, İspanyolca ve Portekizce'nin ikişer sayfası, toplam 14 sayfa) aynı üç alan değişiyor:

| Alan | Değişiyor mu | Ne değişti |
|---|---|---|
| Ad | Hayır | |
| Alt başlık | Hayır | Gerekçe aşağıda |
| **Anahtar kelimeler** | **Evet** | Her dile "günlük" ve "günün bulmacası" arama terimleri eklendi; yer açmak için zayıf ya da tekrar eden kelimeler çıktı |
| **Tanıtım metni** | **Evet** | Günün bulmacasını ve günlük seriyi öne çıkaran yeni metin |
| **Açıklama** | **Evet** | Listenin başına üç "YENİ" madde: günlük seri ve 7. gün sandığı, günün bulmacası, Rekorlarım. Bölüm ve şehir sayısı güncellendi. Mağaza maddesine Vitrin ve "Bir kez dene" eklendi. Hatırlatma maddesine seri hatırlatması eklendi. Son satıra Reklamsız Paket eklendi. "Can yok" maddesi şehir maddesiyle birleşti, kombo maddesi çıktı; liste 15'ten 16 maddeye çıktı |
| Yenilikler | Evet | Metinler `docs/arsiv/magaza-metinleri-1.2.0.md` içinde |

En kolayı: her dil sayfasında üç kutuyu (Tanıtım metni, Açıklama, Anahtar kelimeler) aşağıdaki o dilin bölümünden yeniden yapıştırmak. Açıklamada `> ` işaretleri yapıştırılmaz, yalnızca metin.

- **Tanıtım metni** incelemesiz değişir: istenirse sürüm onaylandıktan sonra da güncellenebilir. Açıklama ve anahtar kelimeler yalnızca yeni sürümle değişir.
- **Doğrulanan bilgiler (17 Aralık 2026):**
  - Bölüm sayısı canlı `levels.json`'dan: `open: 150`, şehir planı 20+20+20+20+20+20+30 = 7 şehir. Panelden yeni şehir açıldıkça bu sayı eskir; bir sonraki sürümde yeniden bakılmalı.
  - Güçlendirici adları (Vinç, Bant Düzenleyici, Ekstra Rampa), Vitrin, "Bir kez dene", Rekorlarım, sandık kademeleri (bronz, gümüş, altın), seri hatırlatması ve günün bulmacası sonucunu paylaşma oyunun çevirilerinde ve kodunda var.
  - Oyun içi adlar her dilde oyunun kendi çevirisiyle aynı. Vitrin örneğin Almancada "Highlights", İspanyolcada "Destacados", Japoncada "おすすめ".
- **Bilerek yazılmayanlar:** 1.2.0'ın kapalı kozmetikleri (5 yeni tema, yeni izler, dokunma efektleri, kutlamalar) ve sezon temaları. Mağaza maddesi yalnızca bugün açık olan apron temalarından ve sürüş izlerinden söz ediyor.
- **Alt başlık neden değişmedi:**
  - Alt başlık adla birlikte en ağır aranan alan. Bugünkü "renk eşleştirme / colour sort" oyunun türünü anlatan, en çok aranan terim.
  - "Daily puzzle" tek başına çok rekabetli bir terim (gazete bulmacaları, Wordle benzerleri); bu oyunu arayan kişiyi pek getirmez.
  - App Store anahtar kelimeleri ad ve alt başlıktaki kelimelerle birleştirir. "daily" anahtar kelimelerde, "puzzle" adda ya da alt başlıkta olduğu için "daily puzzle" araması zaten yakalanıyor. Bu yüzden terim anahtar kelimelere kondu, alt başlık korundu.
- **Anahtar kelimelerdeki değişiklikler (her dilde 100 karakter altında):**

| Dil | Eklenen | Çıkan |
|---|---|---|
| Türkçe | günlük, bulmaca | renkli (renk zaten var) |
| English | daily, streak | |
| Deutsch | tagesrätsel, täglich | knobeln, match |
| Français | quotidien, du jour | match, réflexion |
| Español | diario, del día | juego, mente |
| Português | enigma, diário, do dia | jogo, combinar |
| Italiano | giornaliero, del giorno | gioco, smistare, mente |
| Русский | ежедневная, головоломка дня | расслабляющая |
| 日本語 | 今日のパズル, デイリー, 毎日 | カジュアル, 頭脳 |
| 한국어 | 오늘의퍼즐, 일일, 매일 | 두뇌게임 |
| 简体中文 | 每日谜题, 每日, 打卡 | 休闲游戏 |

## Türkçe

- **Ad (30):** Baggage Belt: Valiz Bulmacası (Türkçede yalnız "Baggage Belt" alınmış sayıldı; 12 Ara 2026)
- **Alt başlık (30):** Havalimanında renk eşleştirme
- **Anahtar kelimeler (100):** günlük,renk,bulmaca,bagaj,bavul,havalimanı,araba,park,eşleştirme,zeka,mantık,rahatlatıcı,oyun,uçak
- **Tanıtım metni (170):** Yeni: Günün bulmacası! Her gün herkes aynı bulmacayı çözüyor. Her gün bir bölüm kazan, serini büyüt, 7. günde sandığını aç.
- **Açıklama:**

> Havalimanının en hareketli bandı senin elinde!
>
> Renkli valizler bantta dönüyor, aşağıda bagaj arabaları sıkışmış bekliyor. Önü açık bir arabaya dokun, araba rampaya çıksın ve aynı renkteki valizler hemen binsin. Dolan araba uçağa gider. Ama dikkat: rampalar sınırlı. Hepsi dolarsa sıkışırsın!
>
> • YENİ: Günlük seri: her gün bir bölüm kazan ya da günün bulmacasını çöz, 7. günde sandığını aç; bronzdan altına
> • YENİ: Günün bulmacası: her gün herkes aynı bulmacayı oynuyor; sonucunu arkadaşlarınla paylaş
> • YENİ: Rekorlarım: üst üste kazanma, günlük seri, en az hamle ve dahası
> • 7 şehirde 150 bölüm, hepsi çözülebilir; yeni şehirler yolda. Can yok, istediğin kadar oyna
> • Her şehrin sonunda ödülü iki katı "Büyük Kalkış"
> • Dalga dalga gelen uçuşlar, "Zor" ve "Çok Zor" bölümler
> • Bagaj trenleri, uzun arabalar, çapraz arabalar, döner tablalar
> • Gümrük kilitleri, renkli bariyerler, açılıp kapanan kapılar, sisli garajlar ve "?" işaretli gizli arabalar
> • Uçuş panelinde gelecek valizleri gör, planını yap: ama hemen sıradaki üçü kapağın altında!
> • Yıldızlarla dünya şehirlerinin kartpostallarını parça parça tamamla
> • Mağazada apron temaları ve sürüş izleri: öne çıkanlar Vitrin'de, her görünümü almadan önce bir kez ücretsiz dene
> • Sınırlı süreli meydan okumalar, yardımsız geçince 2 kat jeton
> • İsteğe bağlı hatırlatmalar: günlük hediyen hazır olunca ve serin bitmek üzereyken
> • Vinç, Bant Düzenleyici ve Ekstra Rampa güçlendiricileri
> • Renk körleri için her renkte ayrı sembol
> • İnternetsiz oynanabilir
>
> Oyun ücretsizdir; isteğe bağlı uygulama içi satın alımlar ve reklamlar içerir. Reklamsız Paket bölüm aralarındaki reklamları kalıcı olarak kaldırır.

## English

- **Name (30):** Baggage Belt
- **Subtitle (30):** Colour sort luggage puzzle
- **Keywords (100):** puzzle,daily,sort,color,luggage,baggage,airport,cart,parking,match,brain,relaxing,logic,streak
- **Promotional text (170):** New: the Daily puzzle! Everyone gets the same puzzle each day. Win every day to grow your streak and open a chest on day 7.
- **Description:**

> The busiest belt at the airport is yours to run!
>
> Colourful suitcases spin on the belt while luggage carts wait, jammed, below. Tap a cart with a clear way out: it drives up to a dock and every bag of its colour hops on. Full carts head for the plane. But docks are limited. Fill them all and you're stuck!
>
> • NEW: Daily streak: win a level or solve the daily puzzle every day and open a chest on day 7, from bronze up to gold
> • NEW: Daily puzzle: the same puzzle for everyone, every day. Share your result with friends
> • NEW: My records: wins in a row, your daily streak, fewest moves and more
> • 150 levels across 7 cities, every one solvable, and new cities on the way. No lives: play as long as you like
> • Every city ends with a double-reward "Big Departure"
> • Flights that arrive in waves, plus Hard and Super Hard levels
> • Baggage trains, long carts, diagonal carts and turntables
> • Customs locks, colour barriers, flipping gates, foggy garages and mystery "?" carts
> • See upcoming bags on the flight panel and plan ahead, but the next three hide under the cover!
> • Spend stars to piece together postcards of cities around the world
> • Apron themes and departure trails in the shop: featured looks in the Showcase, and try any look once for free before you buy
> • Limited-time challenges with double coins when you play without help
> • Optional reminders for your daily gift and your streak
> • Crane, Belt Sorter and Extra Dock boosters
> • A symbol for every colour, for colour-blind players
> • Play offline
>
> Free to play; contains optional in-app purchases and ads. The No-Ads Pack removes the ads between levels for good.

## Diğer diller

App Store Connect → sürüm sayfası → sağ üstteki dil menüsü (**English (U.S.)** yazan yer) → dili seç. Her dilde aynı alanlar var. **Ad** her dilde **Baggage Belt**. Ekran görüntüleri ve video eklenmeyen dilde İngilizceler görünür.

Hangi App Store Connect dili nereye gidiyor:

| Metin | App Store Connect'te eklenecek diller |
|---|---|
| Türkçe | Turkish |
| Deutsch | German |
| Français | French, **French (Canada)** (Kanada deneme açılışında, önce bu) |
| Español | Spanish (Spain), Spanish (Mexico) |
| Português | Portuguese (Brazil), Portuguese (Portugal) |
| Italiano | Italian |
| Русский | Russian |
| 日本語 | Japanese |
| 한국어 | Korean |
| 简体中文 | Chinese (Simplified) |

Anahtar kelimelerde ad ve alt başlıktaki kelimeler tekrar edilmedi: App Store onları zaten arıyor.

### Deutsch

- **Name (30):** Baggage Belt: Koffer-Puzzle
- **Untertitel (30):** Farben sortieren am Flughafen
- **Keywords (100):** rätsel,tagesrätsel,täglich,sortieren,farbe,koffer,gepäck,wagen,parken,logik,denkspiel,entspannend
- **Werbetext (170):** Neu: das Tagesrätsel! Jeden Tag spielen alle dasselbe Rätsel. Gewinne täglich, baue deine Serie aus und öffne an Tag 7 deine Truhe.
- **Beschreibung:**

> Das geschäftigste Gepäckband am Flughafen gehört dir!
>
> Bunte Koffer drehen ihre Runden auf dem Band, unten stehen die Gepäckwagen im Stau. Tippe auf einen Wagen mit freier Bahn: Er fährt an eine Rampe, und alle Koffer seiner Farbe steigen ein. Volle Wagen fahren zum Flieger. Aber die Rampen sind knapp. Sind alle belegt, steckst du fest!
>
> • NEU: Tagesserie: Gewinne jeden Tag ein Level oder löse das Tagesrätsel und öffne an Tag 7 deine Truhe, von Bronze bis Gold
> • NEU: Tagesrätsel: Jeden Tag spielen alle dasselbe Rätsel. Teile dein Ergebnis mit Freunden
> • NEU: Meine Rekorde: Siege in Folge, Tagesserie, wenigste Züge und mehr
> • 150 Level in 7 Städten, alle lösbar; neue Städte folgen. Keine Leben, spiel so lange du willst
> • Jede Stadt endet mit einem „Großen Abflug“ mit doppelter Belohnung
> • Flüge, die in Wellen ankommen, dazu schwere und sehr schwere Level
> • Gepäckzüge, lange Wagen, diagonale Wagen und Drehscheiben
> • Zollschlösser, Farbschranken, Tore, Nebel und geheimnisvolle „?“-Wagen
> • Sieh auf der Abflugtafel, welche Koffer kommen, und plane voraus – aber die nächsten drei sind verdeckt!
> • Sammle Sterne und setze Postkarten von Städten aus aller Welt zusammen
> • Vorfeld-Themen und Fahrspuren im Shop: Empfehlungen unter „Highlights“, und jeden Look kannst du vor dem Kauf einmal kostenlos testen
> • Zeitlich begrenzte Herausforderungen mit doppelten Münzen ohne Hilfe
> • Optionale Erinnerungen an dein tägliches Geschenk und deine Serie
> • Booster: Kran, Bandsortierer und Extra-Rampe
> • Ein eigenes Symbol für jede Farbe, für farbenblinde Spieler
> • Offline spielbar
>
> Kostenlos spielbar; enthält optionale In-App-Käufe und Werbung. Das Werbefrei-Paket entfernt die Werbung zwischen den Levels dauerhaft.

### Français

- **Name (30):** Baggage Belt: Puzzle Valises
- **Sous-titre (30) :** Tri de couleurs à l'aéroport
- **Mots-clés (100) :** casse-tête,quotidien,du jour,trier,couleur,valise,bagage,chariot,parking,logique,cerveau,relaxant
- **Texte promotionnel (170) :** Nouveau : le Puzzle du jour ! Chaque jour, le même puzzle pour tous. Gagne chaque jour, allonge ta série et ouvre ton coffre le 7e jour.
- **Description :**

> Le tapis à bagages le plus animé de l'aéroport, c'est toi qui le gères !
>
> Des valises colorées tournent sur le tapis pendant que les chariots attendent, coincés, en bas. Touche un chariot dont la voie est libre : il monte à un quai et toutes les valises de sa couleur embarquent. Les chariots pleins filent vers l'avion. Mais les quais sont limités. S'ils sont tous pris, tu es bloqué !
>
> • NOUVEAU : Série quotidienne : gagne un niveau ou résous le puzzle du jour chaque jour et ouvre ton coffre le 7e jour, du bronze à l’or
> • NOUVEAU : Puzzle du jour : chaque jour, le même puzzle pour tout le monde. Partage ton résultat avec tes amis
> • NOUVEAU : Mes records : victoires d’affilée, série quotidienne, moins de coups et plus encore
> • 150 niveaux dans 7 villes, tous solubles ; de nouvelles villes arrivent. Pas de vies, joue autant que tu veux
> • Chaque ville se termine par un « Grand Départ » à récompense doublée
> • Des vols qui arrivent par vagues, et des niveaux Difficiles et Très difficiles
> • Trains de bagages, chariots longs, chariots en diagonale et plaques tournantes
> • Cadenas de douane, barrières colorées, portails, brouillard et chariots mystère « ? »
> • Vois les prochaines valises sur le panneau des départs et anticipe… mais les trois suivantes sont cachées !
> • Gagne des étoiles pour compléter des cartes postales de villes du monde entier
> • Thèmes de tarmac et traînées dans la boutique : les coups de cœur en Vitrine, et chaque look s’essaie une fois gratuitement avant l’achat
> • Défis à durée limitée, pièces doublées si tu joues sans aide
> • Rappels facultatifs pour ton cadeau du jour et ta série
> • Boosters : Grue, Trieur de tapis et Quai bonus
> • Un symbole pour chaque couleur, pour les joueurs daltoniens
> • Jouable hors ligne
>
> Gratuit ; contient des achats intégrés facultatifs et des publicités. Le Pack sans pub supprime définitivement les pubs entre les niveaux.

### Español

- **Name (30):** Baggage Belt: Puzle Maletas
- **Subtítulo (30):** Colores en el aeropuerto
- **Palabras clave (100):** rompecabezas,diario,del día,clasificar,color,equipaje,aeropuerto,carro,parking,lógica,relajante
- **Texto promocional (170):** Nuevo: ¡el Puzle del día! Cada día, el mismo puzle para todos. Gana cada día, alarga tu racha y abre tu cofre el 7.º día.
- **Descripción:**

> ¡La cinta de equipaje más concurrida del aeropuerto está en tus manos!
>
> Las maletas de colores giran en la cinta mientras los carros esperan atascados abajo. Toca un carro con el camino libre: sube a una rampa y todas las maletas de su color se suben. Los carros llenos se van al avión. Pero hay pocas rampas. Si se llenan todas, ¡te quedas atascado!
>
> • NUEVO: Racha diaria: gana un nivel o resuelve el puzle del día cada día y abre tu cofre el 7.º día, de bronce a oro
> • NUEVO: Puzle del día: cada día, el mismo puzle para todos. Comparte tu resultado con tus amigos
> • NUEVO: Mis récords: victorias seguidas, racha diaria, menos movimientos y más
> • 150 niveles en 7 ciudades, todos con solución; llegan más ciudades. Sin vidas: juega todo lo que quieras
> • Cada ciudad termina con un «Gran Despegue» con premio doble
> • Vuelos que llegan en oleadas y niveles Difícil y Muy difícil
> • Trenes de equipaje, carros largos, carros en diagonal y plataformas giratorias
> • Candados de aduana, barreras de color, puertas, niebla y carros misteriosos «?»
> • Mira en el panel de salidas qué maletas vienen y planifica, ¡pero las tres siguientes están tapadas!
> • Gana estrellas y completa postales de ciudades de todo el mundo
> • Temas de pista y estelas en la tienda: lo mejor en Destacados, y cada estilo se puede probar una vez gratis antes de comprarlo
> • Desafíos por tiempo limitado con monedas dobles si juegas sin ayuda
> • Recordatorios opcionales para tu regalo diario y tu racha
> • Potenciadores: Grúa, Ordenador de cinta y Rampa extra
> • Un símbolo para cada color, para jugadores daltónicos
> • Se puede jugar sin conexión
>
> Gratis; incluye compras opcionales dentro de la app y anuncios. El Pack sin anuncios quita para siempre los anuncios entre niveles.

### Português (Brasil)

- **Name (30):** Baggage Belt: Puzzle de Malas
- **Subtítulo (30):** Separe cores no aeroporto
- **Palavras-chave (100):** puzzle,enigma,diário,do dia,ordenar,cor,mala,bagagem,carrinho,estacionar,lógica,mente,relaxante
- **Texto promocional (170):** Novo: o Enigma do dia! Todo dia, o mesmo enigma para todos. Vença todos os dias, aumente sua sequência e abra seu baú no 7º dia.
- **Descrição:**

> A esteira de bagagens mais movimentada do aeroporto está nas suas mãos!
>
> Malas coloridas giram na esteira enquanto os carrinhos esperam, presos, lá embaixo. Toque em um carrinho com o caminho livre: ele vai até uma rampa e todas as malas da sua cor embarcam. Carrinhos cheios seguem para o avião. Mas as rampas são poucas. Se todas encherem, você fica preso!
>
> • NOVO: Sequência diária: vença um nível ou resolva o enigma do dia todos os dias e abra seu baú no 7º dia, do bronze ao ouro
> • NOVO: Enigma do dia: todo dia, o mesmo enigma para todos. Compartilhe seu resultado com os amigos
> • NOVO: Meus recordes: vitórias seguidas, sequência diária, menos jogadas e muito mais
> • 150 níveis em 7 cidades, todos com solução; novas cidades a caminho. Sem vidas: jogue quanto quiser
> • Cada cidade termina com uma "Grande Partida" com prêmio em dobro
> • Voos que chegam em ondas, além de níveis Difícil e Muito difícil
> • Trens de bagagem, carrinhos longos, carrinhos diagonais e plataformas giratórias
> • Cadeados da alfândega, barreiras coloridas, portões, neblina e carrinhos misteriosos "?"
> • Veja no painel de partidas as malas que estão chegando e planeje, mas as três próximas ficam cobertas!
> • Ganhe estrelas e complete cartões-postais de cidades do mundo todo
> • Temas de pátio e rastros na loja: destaques na Vitrine, e cada visual pode ser testado uma vez de graça antes de comprar
> • Desafios por tempo limitado com moedas em dobro se você jogar sem ajuda
> • Lembretes opcionais para seu presente diário e sua sequência
> • Reforços: Guindaste, Organizador de esteira e Rampa extra
> • Um símbolo para cada cor, para jogadores daltônicos
> • Dá para jogar offline
>
> Grátis para jogar; contém compras opcionais no app e anúncios. O Pacote sem anúncios remove de vez os anúncios entre os níveis.

### Italiano

- **Name (30):** Baggage Belt: Puzzle Valigie
- **Sottotitolo (30):** Smista i colori in aeroporto
- **Parole chiave (100):** rompicapo,giornaliero,del giorno,ordinare,valigia,bagagli,carrello,parcheggio,logica,rilassante
- **Testo promozionale (170):** Novità: il Puzzle del giorno! Ogni giorno lo stesso puzzle per tutti. Vinci ogni giorno, allunga la serie e apri lo scrigno al 7° giorno.
- **Descrizione:**

> Il nastro bagagli più trafficato dell'aeroporto è nelle tue mani!
>
> Valigie colorate girano sul nastro mentre i carrelli aspettano, bloccati, qui sotto. Tocca un carrello con la strada libera: sale su una rampa e tutte le valigie del suo colore salgono a bordo. I carrelli pieni partono verso l'aereo. Ma le rampe sono poche. Se si riempiono tutte, sei bloccato!
>
> • NOVITÀ: Serie giornaliera: vinci un livello o risolvi il puzzle del giorno ogni giorno e apri lo scrigno al 7° giorno, dal bronzo all'oro
> • NOVITÀ: Puzzle del giorno: ogni giorno lo stesso puzzle per tutti. Condividi il tuo risultato con gli amici
> • NOVITÀ: I miei record: vittorie di fila, serie giornaliera, meno mosse e altro ancora
> • 150 livelli in 7 città, tutti risolvibili; nuove città in arrivo. Niente vite: gioca quanto vuoi
> • Ogni città finisce con una "Grande Partenza" a premio doppio
> • Voli che arrivano a ondate, più livelli Difficili e Molto difficili
> • Treni bagagli, carrelli lunghi, carrelli diagonali e piattaforme girevoli
> • Lucchetti della dogana, barriere colorate, cancelli, nebbia e carrelli misteriosi "?"
> • Guarda sul tabellone delle partenze quali valigie arrivano e pianifica, ma le prossime tre sono coperte!
> • Guadagna stelle e completa cartoline di città di tutto il mondo
> • Temi del piazzale e scie nel negozio: i consigli in Vetrina, e ogni look si può provare una volta gratis prima di comprarlo
> • Sfide a tempo limitato con monete doppie se giochi senza aiuti
> • Promemoria facoltativi per il regalo giornaliero e la tua serie
> • Potenziamenti: Gru, Riordina nastro e Rampa extra
> • Un simbolo per ogni colore, per i giocatori daltonici
> • Si gioca anche offline
>
> Gratis; contiene acquisti in-app facoltativi e pubblicità. Il Pacchetto senza pubblicità elimina per sempre la pubblicità tra i livelli.

### Русский

- **Name (30):** Baggage Belt: Пазл с багажом
- **Подзаголовок (30):** Сортировка цветов в аэропорту
- **Ключевые слова (100):** ежедневная,головоломка дня,сортировка,цвет,чемодан,багаж,тележка,парковка,логика,пазл,мозг,игра
- **Рекламный текст (170):** Новое: головоломка дня! Каждый день одна головоломка для всех. Побеждай ежедневно, продлевай серию и открывай сундук на 7-й день.
- **Описание:**

> Самая оживлённая багажная лента аэропорта — в твоих руках!
>
> Разноцветные чемоданы кружат по ленте, а внизу толпятся багажные тележки. Нажми на тележку со свободным путём: она подъедет к рампе, и все чемоданы её цвета сядут в неё. Полные тележки уезжают к самолёту. Но рамп мало. Если все заняты — тупик!
>
> • НОВОЕ: Ежедневная серия: каждый день выигрывай уровень или решай головоломку дня, а на 7-й день открывай сундук — от бронзового до золотого
> • НОВОЕ: Головоломка дня: каждый день одна головоломка для всех. Делись результатом с друзьями
> • НОВОЕ: Мои рекорды: победы подряд, ежедневная серия, меньше всего ходов и многое другое
> • 150 уровней в 7 городах, все проходимы; новые города уже в пути. Никаких жизней — играй сколько хочешь
> • Каждый город завершается «Большим вылетом» с двойной наградой
> • Рейсы, прилетающие волнами, а также сложные и очень сложные уровни
> • Багажные поезда, длинные и диагональные тележки, поворотные круги
> • Таможенные замки, цветные шлагбаумы, ворота, туман и тележки-загадки «?»
> • Смотри на табло вылетов, какие чемоданы на подходе, и планируй — но следующие три скрыты!
> • Собирай звёзды и складывай открытки городов мира
> • Темы перрона и следы в магазине: лучшее на Витрине, а любой вид можно один раз бесплатно попробовать перед покупкой
> • Испытания на ограниченное время: вдвое больше монет без подсказок
> • Необязательные напоминания о ежедневном подарке и серии
> • Бустеры: Кран, Сортировщик ленты и Дополнительная рампа
> • Свой символ для каждого цвета — для игроков с дальтонизмом
> • Можно играть без интернета
>
> Бесплатная игра; есть необязательные встроенные покупки и реклама. Набор «Без рекламы» навсегда убирает рекламу между уровнями.

### 日本語

- **Name (30):** Baggage Belt: 荷物仕分けパズル
- **サブタイトル (30):** 空港で色をそろえよう
- **キーワード (100):** 今日のパズル,デイリー,毎日,仕分け,整理,スーツケース,荷物,カート,駐車,脳トレ,ロジック,癒し,マッチ,暇つぶし,ゲーム,色合わせ,飛行機,旅行,ベルト,無料
- **プロモーションテキスト (170):** 新登場「今日のパズル」！毎日みんなが同じパズルに挑戦。毎日勝って連続記録を伸ばし、7日目に宝箱を開けよう。
- **説明:**

> 空港でいちばん忙しいベルトコンベアを任されたのはあなた！
>
> カラフルなスーツケースがベルトの上を回り、下では荷物カートが渋滞中。前が空いているカートをタップすると、カートが乗り場へ進み、同じ色のスーツケースが次々と乗り込みます。満載のカートは飛行機へ出発。でも乗り場の数には限りがあります。全部ふさがったら行き詰まり！
>
> ・【新】毎日の連続記録：毎日レベルをクリアするか今日のパズルを解いて、7日目に宝箱を開けよう。銅から金へ
> ・【新】今日のパズル：毎日みんなが同じパズルに挑戦。結果を友だちにシェアしよう
> ・【新】マイ記録：連勝、毎日の連続記録、最少手数など
> ・7つの街に150レベル、すべてクリア可能。新しい街も準備中。ライフ制なしで好きなだけ遊べます
> ・各都市の最後は報酬2倍の「ビッグフライト」
> ・次々とやってくるフライト、ハード・超ハードレベルも
> ・荷物列車、ロングカート、ななめカート、ターンテーブル
> ・税関ロック、カラーバー、ゲート、霧のガレージ、「？」のミステリーカート
> ・出発案内板で次のスーツケースを確認して作戦を立てよう。ただし直近の3つはカバーの下！
> ・星を集めて世界の街のポストカードを完成させよう
> ・ショップでエプロンのテーマとカートの軌跡。「おすすめ」で注目アイテムをチェック、購入前に1回無料で試せます
> ・期間限定チャレンジ、ブースターなしならコイン2倍
> ・デイリーギフトの準備ができたときと、連続記録が途切れそうなときにお知らせ(任意)
> ・ブースター：クレーン、ベルト整理、追加ランプ
> ・すべての色に専用マーク付き。色の見分けが苦手な方も安心
> ・オフラインでも遊べます
>
> 基本プレイ無料。任意のアプリ内課金と広告を含みます。広告なしパックでレベル間の広告が表示されなくなります。

### 한국어

- **Name (30):** Baggage Belt: 수하물 퍼즐
- **부제 (30):** 공항에서 색깔 맞추기
- **키워드 (100):** 오늘의퍼즐,일일,매일,분류,정렬,가방,수하물,카트,주차,두뇌,논리,힐링,매치,게임,여행,비행기,색맞추기,캐주얼,무료,여행가방,캐리어
- **프로모션 텍스트 (170):** 새로운 '오늘의 퍼즐'! 매일 모두가 같은 퍼즐을 풀어요. 매일 이겨서 연속 기록을 늘리고 7일째에 상자를 열어 보세요.
- **설명:**

> 공항에서 가장 바쁜 수하물 벨트가 당신 손에 달렸어요!
>
> 알록달록한 가방이 벨트 위를 돌고, 아래에는 수하물 카트들이 꽉 막혀 기다리고 있어요. 앞이 비어 있는 카트를 탭하면 카트가 램프로 올라가고 같은 색 가방이 모두 탑니다. 가득 찬 카트는 비행기로 출발! 하지만 램프는 몇 개뿐이에요. 모두 차 버리면 꼼짝 못 해요!
>
> • 신규: 일일 연속 기록: 매일 레벨을 깨거나 오늘의 퍼즐을 풀고, 7일째에 상자를 열어 보세요. 브론즈부터 골드까지
> • 신규: 오늘의 퍼즐: 매일 모두가 같은 퍼즐을 풀어요. 결과를 친구와 공유하세요
> • 신규: 내 기록: 연승, 일일 연속 기록, 최소 이동 등
> • 7개 도시, 150개 레벨, 모두 풀 수 있어요. 새 도시도 준비 중. 목숨 제한 없이 원하는 만큼 플레이
> • 도시마다 마지막은 보상 2배 '빅 출발'
> • 차례로 몰려오는 항공편, 어려움·매우 어려움 레벨
> • 수하물 열차, 긴 카트, 대각선 카트, 회전판
> • 세관 자물쇠, 색깔 차단기, 게이트, 안개 차고, '?' 미스터리 카트
> • 출발 안내판에서 다음 가방을 보고 계획을 세우세요. 단, 바로 다음 세 개는 덮개 아래에!
> • 별을 모아 세계 도시의 엽서를 완성하세요
> • 상점의 계류장 테마와 카트 출발 흔적: '추천'에서 눈길 가는 아이템을 보고, 사기 전에 한 번 무료로 써 보세요
> • 기간 한정 챌린지, 도움 없이 깨면 코인 2배
> • 일일 선물이 준비되거나 연속 기록이 끊기려 할 때 알림(선택)
> • 부스터: 크레인, 벨트 정리기, 추가 램프
> • 색맹 플레이어를 위해 색깔마다 고유한 기호
> • 오프라인 플레이 가능
>
> 무료 플레이, 선택적 인앱 구매와 광고가 포함되어 있어요. 광고 제거 패키지로 레벨 사이 광고를 영구히 없앨 수 있어요.

### 简体中文

- **Name (30):** Baggage Belt: 行李分拣解谜
- **副标题 (30):** 机场颜色配对
- **关键词 (100):** 每日谜题,每日,打卡,排序,行李,行李箱,推车,停车,益智,烧脑,逻辑,休闲,解压,小游戏,匹配,整理,旅行,飞机,传送带,免费,动脑,配色
- **推广文本 (170):** 全新“每日谜题”！每天所有人玩同一道谜题。每天获胜，延续连胜，第 7 天打开宝箱。
- **描述:**

> 机场最繁忙的行李传送带，交给你来指挥！
>
> 彩色行李箱在传送带上转个不停，下方的行李推车挤成一团。点击前方畅通的推车，它会开到装货位，同色的行李立刻上车。装满的推车开往飞机。但装货位有限，全部占满就无路可走了！
>
> • 【新】每日连胜：每天赢一关或解开每日谜题，第 7 天打开宝箱，从铜宝箱到金宝箱
> • 【新】每日谜题：每天所有人玩同一道谜题，还能把成绩分享给朋友
> • 【新】我的纪录：连胜场数、每日连胜天数、最少步数等
> • 7座城市共150关，每关都有解；更多城市即将到来。没有体力限制，想玩多久就玩多久
> • 每座城市的最后一关是双倍奖励的“盛大起飞”
> • 分批到达的航班，以及困难和超难关卡
> • 行李列车、长推车、斜向推车和转盘
> • 海关锁、彩色栏杆、闸门、雾中车库和“？”神秘推车
> • 在出发信息屏上查看即将到来的行李并提前规划——但接下来的三件被盖住了！
> • 收集星星，拼出世界各地城市的明信片
> • 商店里的停机坪主题和推车尾迹：在“精选”里看推荐，每款外观购买前都能免费试用一次
> • 限时挑战，不用道具通关金币翻倍
> • 每日礼物准备好或连胜快要中断时提醒你（可选）
> • 道具：吊车、传送带整理和额外装货位
> • 每种颜色都有专属符号，色盲玩家也能轻松游玩
> • 无需联网即可游玩
>
> 免费游戏；包含可选的应用内购买和广告。免广告礼包可永久去除关卡之间的广告。

## 1.1.0: Yenilikler (What's New) metinleri

1.2.0'ın Yenilikler metinleri `docs/arsiv/magaza-metinleri-1.2.0.md` içinde. Aşağıdakiler 1.1.0'ın, kayıt için duruyor.

Dilleri 1.1.0 sürümüyle eklediğin için App Store Connect her dilde **Yenilikler (What's New in This Version)** alanını da ister. Her dil sayfasında bu kutuya ilgili metni yapıştır. Tema ve iz adları oyunun kendi çevirileriyle aynı. Panelde kapalı olan yeni temalar ve efektler bilerek yazılmadı: açılınca bir sonraki sürümün metnine eklenir.

### Türkçe (Turkish)

```
1.1 ile gelenler:
• Mağazada temalar: apronu Gün Doğumu, Tropik, Karlı Apron, Yılbaşı, Retro ve Neon Şehir görünümleriyle süsle.
• Sürüş izleri: arabalarının arkasında konfeti, yıldızlar, duman izi ve havai fişek.
• Meydan okumalar: sınırlı süreli özel bölüm paketleri; bir bölümü yardımsız geçersen 2 kat jeton.
• İsteğe bağlı hatırlatmalar: günlük hediyen hazır olunca haber verelim (Ayarlar'dan istediğin zaman kapatabilirsin).
• Şehirlerin uzunluğu artık değişiyor ve her şehir bir Büyük Kalkış'la bitiyor.
• Daha akıcı ipuçları ve birçok küçük düzeltme.
```

### English (U.S.), birincil dil

```
New in Baggage Belt 1.1:
• Shop themes: dress up the apron with Sunrise, Tropical, Snowy Apron, Holidays, Retro and Neon City looks.
• Departure trails: confetti, stars, contrail and fireworks behind your carts.
• Challenges: special level packs for a limited time, with double coins when you clear a level without help.
• Optional reminders when your daily gift is ready (you choose; turn them off any time in Settings).
• Cities now vary in length, and every city ends with a Big Departure.
• Smoother tips and many small fixes.
```

### Deutsch (German)

```
Neu in Baggage Belt 1.1:
• Themen im Shop: Gestalte das Vorfeld mit Sonnenaufgang, Tropisch, Verschneites Vorfeld, Feiertage, Retro und Neon-Stadt.
• Fahrspuren: Konfetti, Sterne, Kondensstreifen und Feuerwerk hinter deinen Wagen.
• Herausforderungen: besondere Levelpakete für kurze Zeit, mit doppelten Münzen, wenn du ein Level ohne Hilfe schaffst.
• Optionale Erinnerungen, wenn dein tägliches Geschenk bereit ist (du entscheidest; jederzeit in den Einstellungen abschaltbar).
• Städte sind jetzt unterschiedlich lang, und jede Stadt endet mit einem Großen Abflug.
• Flüssigere Tipps und viele kleine Verbesserungen.
```

### Français (French, French (Canada))

```
Nouveautés de Baggage Belt 1.1 :
• Thèmes dans la boutique : décore le tarmac avec Lever du soleil, Tropical, Tarmac enneigé, Fêtes, Rétro et Ville néon.
• Traînées de départ : confettis, étoiles, traînée blanche et feu d'artifice derrière tes chariots.
• Défis : des packs de niveaux spéciaux pour une durée limitée, avec des pièces doublées si tu réussis un niveau sans aide.
• Rappels facultatifs quand ton cadeau du jour est prêt (c'est toi qui choisis ; désactivables à tout moment dans les Réglages).
• Les villes ont maintenant des longueurs différentes, et chaque ville se termine par un Grand Départ.
• Des conseils plus fluides et de nombreuses petites corrections.
```

### Español (Spanish (Spain), Spanish (Mexico))

```
Novedades de Baggage Belt 1.1:
• Temas en la tienda: decora la pista con Amanecer, Tropical, Pista nevada, Fiestas, Retro y Ciudad neón.
• Estelas de salida: confeti, estrellas, estela y fuegos artificiales detrás de tus carros.
• Desafíos: paquetes de niveles especiales por tiempo limitado, con monedas dobles si superas un nivel sin ayuda.
• Recordatorios opcionales cuando tu regalo diario esté listo (tú decides; desactívalos cuando quieras en Ajustes).
• Ahora las ciudades tienen distinta longitud y cada una termina con un Gran Despegue.
• Consejos más fluidos y muchas pequeñas mejoras.
```

### Português (Portuguese (Brazil), Portuguese (Portugal))

```
Novidades do Baggage Belt 1.1:
• Temas na loja: decore o pátio com Nascer do sol, Tropical, Pátio nevado, Festas, Retrô e Cidade neon.
• Rastros de partida: confete, estrelas, rastro de fumaça e fogos de artifício atrás dos seus carrinhos.
• Desafios: pacotes de fases especiais por tempo limitado, com moedas em dobro quando você passa uma fase sem ajuda.
• Lembretes opcionais quando seu presente diário estiver pronto (você escolhe; desative quando quiser em Ajustes).
• Agora as cidades têm tamanhos diferentes e cada uma termina com uma Grande Partida.
• Dicas mais suaves e várias pequenas correções.
```

### Italiano (Italian)

```
Novità di Baggage Belt 1.1:
• Temi nel negozio: decora il piazzale con Alba, Tropicale, Piazzale innevato, Feste, Retrò e Città neon.
• Scie di partenza: coriandoli, stelle, scia di condensa e fuochi d'artificio dietro i tuoi carrelli.
• Sfide: pacchetti di livelli speciali per un periodo limitato, con monete doppie se superi un livello senza aiuti.
• Promemoria facoltativi quando il tuo regalo giornaliero è pronto (scegli tu; disattivali quando vuoi nelle Impostazioni).
• Ora le città hanno lunghezze diverse e ognuna si conclude con una Grande Partenza.
• Suggerimenti più fluidi e tante piccole correzioni.
```

### Русский (Russian)

```
Новое в Baggage Belt 1.1:
• Темы в магазине: украсьте перрон темами «Рассвет», «Тропики», «Снежный перрон», «Праздники», «Ретро» и «Неоновый город».
• Следы при отъезде: конфетти, звёзды, инверсионный след и фейерверк за вашими тележками.
• Испытания: особые наборы уровней на ограниченное время; пройдите уровень без подсказок и получите вдвое больше монет.
• Необязательные напоминания, когда готов ежедневный подарок (решаете вы; отключить можно в любой момент в Настройках).
• Теперь города разной длины, и каждый заканчивается Большим вылетом.
• Более плавные подсказки и много мелких исправлений.
```

### 日本語 (Japanese)

```
Baggage Belt 1.1 の新機能:
• ショップのテーマ:朝焼け、トロピカル、雪のエプロン、ホリデー、レトロ、ネオンシティでエプロンを飾ろう。
• 出発の軌跡:カートのうしろに紙吹雪、スター、飛行機雲、花火。
• チャレンジ:期間限定の特別ステージパック。ブースターなしでクリアするとコイン2倍。
• デイリーギフトの準備ができたらお知らせ(任意。設定からいつでもオフにできます)。
• 都市ごとにステージ数が変わり、どの都市も最後は「ビッグフライト」で締めくくり。
• ヒントがよりスムーズに。そのほか多数の細かな修正。
```

### 한국어 (Korean)

```
Baggage Belt 1.1 새로운 기능:
• 상점 테마: 해돋이, 트로피컬, 눈 덮인 계류장, 연말, 레트로, 네온 시티로 계류장을 꾸며 보세요.
• 출발 흔적: 카트 뒤로 색종이, 별, 비행운, 불꽃놀이.
• 챌린지: 기간 한정 특별 레벨 팩. 도움 없이 레벨을 깨면 코인 2배.
• 일일 선물이 준비되면 알림(선택 사항이며 설정에서 언제든 끌 수 있어요).
• 이제 도시마다 길이가 다르고, 모든 도시는 '빅 출발'로 마무리돼요.
• 더 매끄러워진 팁과 여러 작은 수정.
```

### 简体中文 (Chinese (Simplified))

```
Baggage Belt 1.1 新内容：
• 商店主题：用日出、热带、雪中停机坪、节日、复古和霓虹城装扮停机坪。
• 出发尾迹：推车后面留下彩纸、星星、尾迹云和烟花。
• 挑战：限时特别关卡包，不用道具通关可获得双倍金币。
• 每日礼物准备好时提醒你（可选，随时可在设置中关闭）。
• 城市的长度现在各不相同，每座城市都以“盛大起飞”收尾。
• 更流畅的提示和许多小修复。
```
