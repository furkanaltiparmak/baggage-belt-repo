# Yeni şehir adlarının sırası

Panelde "+ Yeni şehir" bu sıradaki ilk boş adı önerir (planda kullanılan adlar atlanır). Kural: en ünlü
boş şehir gelir, ama aynı ülkeden art arda en fazla 2 şehir olur. Ünlülük puanı (0–100) bizim
tahminimiz. Listeyi değiştirmek için `scripts/build-city-pool.mjs` düzenlenip çalıştırılır.

Toplam: **253 şehir** (7 tanesi yapıldı, 246 tanesi sırada).

**Kod** bölümdeki uçuş tablosunda görünür ("IST 342"): 3 harfli IATA kodu, şehrin kendi kodu varsa o
(LON, PAR, NYC…), yoksa ana havalimanı. "(yakın)": kendi havalimanı olmayan yer için en yakın
havalimanı. **?**: emin değiliz, kontrol edilmeli. Kodu olmayan şehirde yedek kural: İngilizce adın ilk 3
harfi (A–Z, büyük harf). Panelde şehir sayfasından elle düzeltilebilir.
Kodlu 223 şehir (27 tanesi yakın havalimanı, 13 tanesi emin değil), yedek kodlu 30 şehir.

| # | Şehir | İngilizce | Kod | Ülke | Ünlülük | |
|---|---|---|---|---|---|---|
| 1 | İstanbul | Istanbul | IST | TR | 98 | yapıldı |
| 2 | Paris | Paris | PAR | FR | 100 | yapıldı |
| 3 | Tokyo | Tokyo | TYO | JP | 97 | yapıldı |
| 4 | New York | New York | NYC | US | 99 | yapıldı |
| 5 | Rio | Rio | RIO | BR | 90 | yapıldı |
| 6 | Ankara | Ankara | ESB | TR | 80 | yapıldı |
| 7 | Kapadokya | Cappadocia | NAV (yakın) | TR | 85 | yapıldı |
| 8 | Londra | London | LON | GB | 99 | |
| 9 | Roma | Rome | ROM | IT | 96 | |
| 10 | Dubai | Dubai | DXB | AE | 93 | |
| 11 | Los Angeles | Los Angeles | LAX | US | 92 | |
| 12 | Barselona | Barcelona | BCN | ES | 92 | |
| 13 | Venedik | Venice | VCE | IT | 92 | |
| 14 | Sidney | Sydney | SYD | AU | 90 | |
| 15 | Çin Seddi | Great Wall | BJS (yakın) | CN | 90 | |
| 16 | Hong Kong | Hong Kong | HKG | HK | 89 | |
| 17 | Kahire | Cairo | CAI | EG | 88 | |
| 18 | Berlin | Berlin | BER | DE | 88 | |
| 19 | Amsterdam | Amsterdam | AMS | NL | 88 | |
| 20 | Bangkok | Bangkok | BKK | TH | 88 | |
| 21 | Pekin | Beijing | BJS | CN | 88 | |
| 22 | Las Vegas | Las Vegas | LAS | US | 88 | |
| 23 | Singapur | Singapore | SIN | SG | 87 | |
| 24 | San Francisco | San Francisco | SFO | US | 87 | |
| 25 | Machu Picchu | Machu Picchu | CUZ (yakın) | PE | 87 | |
| 26 | Madrid | Madrid | MAD | ES | 86 | |
| 27 | Atina | Athens | ATH | GR | 86 | |
| 28 | Prag | Prague | PRG | CZ | 86 | |
| 29 | Moskova | Moscow | MOW | RU | 86 | |
| 30 | Santorini | Santorini | JTR | GR | 86 | |
| 31 | Seul | Seoul | SEL | KR | 85 | |
| 32 | Viyana | Vienna | VIE | AT | 85 | |
| 33 | Bali | Bali | DPS | ID | 85 | |
| 34 | Floransa | Florence | FLR | IT | 85 | |
| 35 | Kyoto | Kyoto | UKY **?** | JP | 85 | |
| 36 | Şanghay | Shanghai | SHA | CN | 85 | |
| 37 | Büyük Kanyon | Grand Canyon | GCN | US | 85 | |
| 38 | Miami | Miami | MIA | US | 84 | |
| 39 | Milano | Milan | MIL | IT | 84 | |
| 40 | Petra | Petra | — (yedek PET) | JO | 84 | |
| 41 | Washington | Washington | WAS | US | 84 | |
| 42 | St. Petersburg | St Petersburg | LED | RU | 82 | |
| 43 | Lizbon | Lisbon | LIS | PT | 82 | |
| 44 | Agra | Agra | AGR | IN | 82 | |
| 45 | Şikago | Chicago | CHI | US | 82 | |
| 46 | Maldivler | Maldives | MLE (yakın) | MV | 82 | |
| 47 | Fuji | Mount Fuji | — (yedek MOU) | JP | 82 | |
| 48 | Mumbai | Mumbai | BOM | IN | 80 | |
| 49 | Toronto | Toronto | YTO | CA | 80 | |
| 50 | Meksiko | Mexico City | MEX | MX | 80 | |
| 51 | Buenos Aires | Buenos Aires | BUE | AR | 80 | |
| 52 | Budapeşte | Budapest | BUD | HU | 80 | |
| 53 | Münih | Munich | MUC | DE | 80 | |
| 54 | Pisa | Pisa | PSA | IT | 80 | |
| 55 | Monako | Monaco | MCM **?** | MC | 80 | |
| 56 | Bora Bora | Bora Bora | BOB | PF | 80 | |
| 57 | Havana | Havana | HAV | CU | 79 | |
| 58 | Cape Town | Cape Town | CPT | ZA | 78 | |
| 59 | Marakeş | Marrakesh | RAK | MA | 78 | |
| 60 | Stockholm | Stockholm | STO | SE | 78 | |
| 61 | Antalya | Antalya | AYT | TR | 78 | |
| 62 | Brüksel | Brussels | BRU | BE | 78 | |
| 63 | Edinburgh | Edinburgh | EDI | GB | 78 | |
| 64 | Dublin | Dublin | DUB | IE | 78 | |
| 65 | Kopenhag | Copenhagen | CPH | DK | 78 | |
| 66 | Osaka | Osaka | OSA | JP | 78 | |
| 67 | Kilimanjaro | Kilimanjaro | JRO | TZ | 78 | |
| 68 | Honolulu | Honolulu | HNL | US | 78 | |
| 69 | Cancun | Cancún | CUN | MX | 78 | |
| 70 | Melbourne | Melbourne | MEL | AU | 78 | |
| 71 | Dubrovnik | Dubrovnik | DBV | HR | 77 | |
| 72 | Kuala Lumpur | Kuala Lumpur | KUL | MY | 77 | |
| 73 | Vancouver | Vancouver | YVR | CA | 76 | |
| 74 | Pamukkale | Pamukkale | DNZ (yakın) | TR | 76 | |
| 75 | Napoli | Naples | NAP | IT | 76 | |
| 76 | Zürih | Zurich | ZRH | CH | 76 | |
| 77 | Delhi | Delhi | DEL | IN | 76 | |
| 78 | Puket | Phuket | HKT | TH | 76 | |
| 79 | Abu Dabi | Abu Dhabi | AUH | AE | 76 | |
| 80 | Boston | Boston | BOS | US | 76 | |
| 81 | Efes | Ephesus | ADB (yakın) | TR | 75 | |
| 82 | Sevilla | Seville | SVQ | ES | 75 | |
| 83 | Galapagos | Galápagos | GPS | EC | 75 | |
| 84 | Doha | Doha | DOH | QA | 74 | |
| 85 | Porto | Porto | OPO | PT | 74 | |
| 86 | Cenevre | Geneva | GVA | CH | 74 | |
| 87 | Hiroşima | Hiroshima | HIJ | JP | 74 | |
| 88 | Taipei | Taipei | TPE | TW | 74 | |
| 89 | Luksor | Luxor | LXR | EG | 74 | |
| 90 | Seattle | Seattle | SEA | US | 74 | |
| 91 | New Orleans | New Orleans | MSY | US | 74 | |
| 92 | Montreal | Montreal | YMQ | CA | 74 | |
| 93 | Paskalya Adası | Easter Island | IPC | CL | 74 | |
| 94 | Neuschwanstein | Neuschwanstein | — (yedek NEU) | DE | 74 | |
| 95 | Mikonos | Mykonos | JMK | GR | 74 | |
| 96 | Yellowstone | Yellowstone | — (yedek YEL) | US | 74 | |
| 97 | Reykjavik | Reykjavik | REK | IS | 72 | |
| 98 | Hanoi | Hanoi | HAN | VN | 72 | |
| 99 | Salzburg | Salzburg | SZG | AT | 72 | |
| 100 | Granada | Granada | GRX | ES | 72 | |
| 101 | Oslo | Oslo | OSL | NO | 72 | |
| 102 | Malta | Malta | MLA | MT | 72 | |
| 103 | Siem Reap | Siem Reap | SAI **?** | KH | 72 | |
| 104 | Ha Long | Ha Long Bay | VDO (yakın) **?** | VN | 72 | |
| 105 | Serengeti | Serengeti | — (yedek SER) | TZ | 72 | |
| 106 | Chichén Itzá | Chichén Itzá | — (yedek CHI) | MX | 72 | |
| 107 | Patagonya | Patagonia | — (yedek PAT) | AR | 72 | |
| 108 | Mont-Saint-Michel | Mont-Saint-Michel | — (yedek MON) | FR | 72 | |
| 109 | Cinque Terre | Cinque Terre | — (yedek CIN) | IT | 72 | |
| 110 | Sicilya | Sicily | CTA (yakın) **?** | IT | 72 | |
| 111 | Alaska | Alaska | ANC (yakın) | US | 72 | |
| 112 | İzmir | Izmir | ADB | TR | 70 | |
| 113 | Bodrum | Bodrum | BJV | TR | 70 | |
| 114 | Krakov | Kraków | KRK | PL | 70 | |
| 115 | Köln | Cologne | CGN | DE | 70 | |
| 116 | Helsinki | Helsinki | HEL | FI | 70 | |
| 117 | Marsilya | Marseille | MRS | FR | 70 | |
| 118 | Valensiya | Valencia | VLC | ES | 70 | |
| 119 | Katmandu | Kathmandu | KTM | NP | 70 | |
| 120 | Kazablanka | Casablanca | CAS | MA | 70 | |
| 121 | Auckland | Auckland | AKL | NZ | 70 | |
| 122 | Fiji | Fiji | NAN (yakın) | FJ | 70 | |
| 123 | Hallstatt | Hallstatt | — (yedek HAL) | AT | 70 | |
| 124 | Verona | Verona | VRN | IT | 70 | |
| 125 | Lima | Lima | LIM | PE | 68 | |
| 126 | Brugge | Bruges | — (yedek BRU) | BE | 68 | |
| 127 | Jaipur | Jaipur | JAI | IN | 68 | |
| 128 | Ho Chi Minh | Ho Chi Minh City | SGN | VN | 68 | |
| 129 | Zanzibar | Zanzibar | ZNZ | TZ | 68 | |
| 130 | Madagaskar | Madagascar | TNR (yakın) | MG | 68 | |
| 131 | Quebec | Quebec City | YQB | CA | 68 | |
| 132 | Cusco | Cusco | CUZ | PE | 68 | |
| 133 | Varşova | Warsaw | WAW | PL | 68 | |
| 134 | Goa | Goa | GOI | IN | 68 | |
| 135 | Nairobi | Nairobi | NBO | KE | 66 | |
| 136 | Alanya | Alanya | GZP | TR | 66 | |
| 137 | Zermatt | Zermatt | — (yedek ZER) | CH | 66 | |
| 138 | Şian | Xi’an | XIY | CN | 66 | |
| 139 | Varanasi | Varanasi | VNS | IN | 66 | |
| 140 | Chiang Mai | Chiang Mai | CNX | TH | 66 | |
| 141 | Manila | Manila | MNL | PH | 66 | |
| 142 | Busan | Busan | PUS | KR | 66 | |
| 143 | Semerkant | Samarkand | SKD | UZ | 66 | |
| 144 | Kartagena | Cartagena | CTG | CO | 66 | |
| 145 | Uyuni | Uyuni | UYU | BO | 66 | |
| 146 | Santiago | Santiago | SCL | CL | 66 | |
| 147 | Uluru | Uluru | AYQ | AU | 66 | |
| 148 | Göbeklitepe | Göbekli Tepe | GNY (yakın) | TR | 66 | |
| 149 | Lucerne | Lucerne | — (yedek LUC) | CH | 66 | |
| 150 | Strazburg | Strasbourg | SXB | FR | 66 | |
| 151 | Siena | Siena | — (yedek SIE) | IT | 66 | |
| 152 | Rovaniemi | Rovaniemi | RVN | FI | 66 | |
| 153 | Banff | Banff | YYC (yakın) | CA | 66 | |
| 154 | Mauritius | Mauritius | MRU | MU | 66 | |
| 155 | Seyşeller | Seychelles | SEZ | SC | 66 | |
| 156 | Fethiye | Fethiye | DLM (yakın) | TR | 64 | |
| 157 | Çanakkale | Çanakkale | CKZ | TR | 64 | |
| 158 | Tallinn | Tallinn | TLL | EE | 64 | |
| 159 | Bilbao | Bilbao | BIO | ES | 64 | |
| 160 | Nara | Nara | — (yedek NAR) | JP | 64 | |
| 161 | Sapporo | Sapporo | SPK | JP | 64 | |
| 162 | Lhasa | Lhasa | LXA | CN | 64 | |
| 163 | Cakarta | Jakarta | JKT | ID | 64 | |
| 164 | Bakü | Baku | BAK | AZ | 64 | |
| 165 | Tiflis | Tbilisi | TBS | GE | 64 | |
| 166 | İsfahan | Isfahan | IFN | IR | 64 | |
| 167 | Fes | Fes | FEZ | MA | 64 | |
| 168 | Bogota | Bogotá | BOG | CO | 64 | |
| 169 | Queenstown | Queenstown | ZQN | NZ | 64 | |
| 170 | Meteora | Meteora | — (yedek MET) | GR | 64 | |
| 171 | Hoi An | Hoi An | DAD (yakın) | VN | 64 | |
| 172 | Okinawa | Okinawa | OKA | JP | 64 | |
| 173 | Bursa | Bursa | YEI | TR | 62 | |
| 174 | Mardin | Mardin | MQM | TR | 62 | |
| 175 | Kotor | Kotor | TIV (yakın) | ME | 62 | |
| 176 | Gaziantep | Gaziantep | GZT | TR | 62 | |
| 177 | Bergen | Bergen | BGO | NO | 62 | |
| 178 | Bükreş | Bucharest | BUH | RO | 62 | |
| 179 | Belgrad | Belgrade | BEG | RS | 62 | |
| 180 | Guilin | Guilin | KWL | CN | 62 | |
| 181 | Jeju | Jeju | CJU | KR | 62 | |
| 182 | Şefşavan | Chefchaouen | — (yedek CHE) | MA | 62 | |
| 183 | Tunus | Tunis | TUN | TN | 62 | |
| 184 | Timbuktu | Timbuktu | TOM **?** | ML | 62 | |
| 185 | Ushuaia | Ushuaia | USH | AR | 62 | |
| 186 | Salvador | Salvador | SSA | BR | 62 | |
| 187 | Ölüdeniz | Ölüdeniz | DLM (yakın) | TR | 62 | |
| 188 | Marmaris | Marmaris | DLM (yakın) | TR | 62 | |
| 189 | Riga | Riga | RIX | LV | 62 | |
| 190 | Cebelitarık | Gibraltar | GIB | GI | 62 | |
| 191 | Butan | Bhutan | PBH (yakın) | BT | 62 | |
| 192 | Kerala | Kerala | COK (yakın) | IN | 62 | |
| 193 | Asuan | Aswan | ASW | EG | 62 | |
| 194 | Trabzon | Trabzon | TZX | TR | 60 | |
| 195 | Konya | Konya | KYA | TR | 60 | |
| 196 | Mostar | Mostar | OMO **?** | BA | 60 | |
| 197 | Sofya | Sofia | SOF | BG | 60 | |
| 198 | Kolombo | Colombo | CMB | LK | 60 | |
| 199 | Maskat | Muscat | MCT | OM | 60 | |
| 200 | Kuveyt | Kuwait City | KWI | KW | 60 | |
| 201 | St. Louis | St. Louis | STL | US | 60 | |
| 202 | Quito | Quito | UIO | EC | 60 | |
| 203 | La Paz | La Paz | LPB | BO | 60 | |
| 204 | Montevideo | Montevideo | MVD | UY | 60 | |
| 205 | Brasilia | Brasília | BSB | BR | 60 | |
| 206 | Kuşadası | Kuşadası | ADB (yakın) | TR | 60 | |
| 207 | Lofoten | Lofoten | — (yedek LOF) | NO | 60 | |
| 208 | Tromso | Tromsø | TOS | NO | 60 | |
| 209 | Udaipur | Udaipur | UDR | IN | 60 | |
| 210 | Tikal | Tikal | FRS (yakın) **?** | GT | 60 | |
| 211 | Edirne | Edirne | — (yedek EDI) | TR | 58 | |
| 212 | Şanlıurfa | Şanlıurfa | GNY | TR | 58 | |
| 213 | Yangon | Yangon | RGN | MM | 58 | |
| 214 | Kaş | Kaş | — (yedek KAS) | TR | 58 | |
| 215 | Nemrut | Nemrut | ADF (yakın) | TR | 58 | |
| 216 | Yogyakarta | Yogyakarta | JOG **?** | ID | 58 | |
| 217 | Buhara | Bukhara | BHK | UZ | 58 | |
| 218 | Almatı | Almaty | ALA | KZ | 58 | |
| 219 | Erivan | Yerevan | EVN | AM | 58 | |
| 220 | Dakar | Dakar | DKR | SN | 58 | |
| 221 | Oaxaca | Oaxaca | OAX | MX | 58 | |
| 222 | Valparaiso | Valparaíso | — (yedek VAL) | CL | 58 | |
| 223 | Side | Side | AYT (yakın) | TR | 58 | |
| 224 | Ljubljana | Ljubljana | LJU | SI | 58 | |
| 225 | Bratislava | Bratislava | BTS | SK | 58 | |
| 226 | Uludağ | Uludağ | — (yedek ULU) | TR | 58 | |
| 227 | Vilnius | Vilnius | VNO | LT | 58 | |
| 228 | Safranbolu | Safranbolu | — (yedek SAF) | TR | 56 | |
| 229 | Eskişehir | Eskişehir | AOE | TR | 56 | |
| 230 | Namib | Namib Desert | — (yedek NAM) | NA | 58 | |
| 231 | Hatay | Hatay | HTY | TR | 56 | |
| 232 | Van | Van | VAN | TR | 54 | |
| 233 | Ulan Batur | Ulaanbaatar | ULN **?** | MN | 56 | |
| 234 | Erzurum | Erzurum | ERZ | TR | 54 | |
| 235 | Bozcaada | Bozcaada | — (yedek BOZ) | TR | 54 | |
| 236 | Luang Prabang | Luang Prabang | LPQ | LA | 56 | |
| 237 | Kars | Kars | KSY | TR | 54 | |
| 238 | Ayvalık | Ayvalık | EDO (yakın) **?** | TR | 54 | |
| 239 | Antigua | Antigua Guatemala | — (yedek ANT) | GT | 56 | |
| 240 | Kayseri | Kayseri | ASR | TR | 54 | |
| 241 | Diyarbakır | Diyarbakır | DIY | TR | 54 | |
| 242 | Bariloche | Bariloche | BRC | AR | 56 | |
| 243 | Uzungöl | Uzungöl | TZX (yakın) | TR | 54 | |
| 244 | Rize | Rize | RZV **?** | TR | 52 | |
| 245 | Essaouira | Essaouira | ESU | MA | 56 | |
| 246 | Şirince | Şirince | ADB (yakın) | TR | 52 | |
| 247 | Amasra | Amasra | — (yedek AMA) | TR | 50 | |
| 248 | Hampi | Hampi | — (yedek HAM) | IN | 52 | |
| 249 | Sinop | Sinop | NOP | TR | 50 | |
| 250 | Ordu | Ordu | OGU | TR | 48 | |
| 251 | Lalibela | Lalibela | LLI **?** | ET | 50 | |
| 252 | Abant | Abant | — (yedek ABA) | TR | 48 | |
| 253 | Ahlat | Ahlat | — (yedek AHL) | TR | 46 | |
