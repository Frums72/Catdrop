# Anleitung: App online stellen

Du brauchst einen Computer, GitHub, Railway und Telegram. Mach einen Schritt nach dem anderen.

## 1. Bot in Telegram anlegen
1. Öffne in Telegram den Chat mit **@BotFather**.
2. Schreibe `/newbot` und wähle Name und Nutzername. Beides ist erst mal nur vorläufig, der Nutzername muss auf `bot` enden.
3. BotFather schickt dir einen langen Schlüssel (Token). Kopiere ihn und **zeig ihn niemandem**. Er gehört nicht zu GitHub, sondern nur in Schritt 4.

## 2. Dateien zu GitHub hochladen
1. Entpacke die ZIP-Datei auf dem Computer.
2. Lege auf GitHub ein neues Repository an und stelle es auf **Private**.
3. Klicke auf **uploading an existing file** und ziehe **den Inhalt** des entpackten Ordners hinein, auch den Ordner `public`.
4. Klicke unten auf **Commit changes**.

## 3. Railway verbinden
1. In Railway: **New Project**, dann **Deploy from GitHub repo**, dann dein neues Repository.
2. Rechtsklick auf die freie Fläche, **Volume** wählen, mit der App verbinden, als Pfad `/data` eintragen. Hier liegen alle Spielstände. Ohne Volume sind sie nach jedem Update weg.
3. App anklicken, **Settings**, **Networking**, **Generate Domain**.

## 4. Schlüssel eintragen
App anklicken, **Variables**, dann anlegen:

| Name | Wert |
|---|---|
| `BOT_TOKEN` | der Schlüssel von BotFather |
| `ADMIN_IDS` | deine Telegram-ID. Schreib deinem Bot `/id`, dann schickt er sie dir. |

Danach auf **Deploy** klicken.

## 5. Testen
Schreib deinem Bot `/start` und tippe auf **App öffnen**. Den Admin-Bereich findest du über dein Profilbild oben links, ganz unten.

## Bilder
- Die NFT-Bilder lädt die App automatisch von Telegrams Bildserver (fragment.com). Du musst nichts hochladen.
- Willst du ein Bild ersetzen, lege deins in `public/img/gifts/`. Der Dateiname ist der Gift-Name klein geschrieben mit Bindestrichen, zum Beispiel `plush-pepe.webp`.
- Eigene Box-Bilder kommen in `public/img/boxes/`: zum Beispiel `farm.webp`, `free24.webp`, `winter.webp`. Die Namen aller 28 Boxen stehen in `public/engine.js` ganz oben unter `BOXES`.

## Preise ändern
Die Preise kommen automatisch von Fragment, jede Kollektion etwa einmal pro Stunde. Sprünge über 25 % gelten erst nach drei gleichen Messungen, Sprünge über das Dreifache musst du im Admin-Bereich bestätigen. Ein von Hand gesetzter Preis bleibt, bis du „Use live“ antippst. Die Box-Chancen passen sich automatisch an.

## Wichtig
- Lass in Railway nur **eine** Instanz laufen (Replicas: 1), sonst laufen die Spiele auseinander.

## Promo-Codes für die Promo Box

- Die Promo Box öffnet sich mit einem Code. Jeder Spieler kann jeden Code einmal nutzen.
- Neue Codes legst du im Admin-Bereich unter „Settings“, Karte „Promo codes" an: Code eintippen, Anzahl eintragen, „Create".
- Der Knopf „Check our community for new codes" öffnet deinen Kanal, sobald du bei Railway die Variable `COMMUNITY_URL` anlegst (Beispiel: `https://t.me/deinkanal`).

## Spiele (offen) oder Gift-Shop (zu)

- Umschalten: Profilbild, „Admin“, „Shop“, Karte „What is open?“. Es ist immer nur eins von beiden offen.
- **Gift-Shop:** Spieler sehen nur deine Gifts mit Festpreis in GRAM. Alle Spiele sind auch auf dem Server gesperrt.
- Bezahlt wird direkt in Telegram. Catdrop nimmt kein Geld an und speichert keine Wallet.

### Ein Gift verkaufen
1. In Telegram: dein Profil, Gifts, Gift antippen, verkaufen, Preis in GRAM eingeben.
2. Beim Gift den Link kopieren (`t.me/nft/…`).
3. In Catdrop: Admin, Shop, „Add a gift“. Link und denselben Preis eintragen. Gleicher Link mit neuem Preis ändert den Preis.
4. Hat das Gift einen neuen Besitzer, verschwindet es von selbst aus dem Shop und der Bot schreibt dir.

Vorher einmal „Seller details“ ausfüllen (Name, Adresse, Kontakt). Ohne diese Angaben zeigt der Shop keine Gifts.

Alles ab hier gilt, solange die Spiele offen sind (so ist es eingestellt).

## Spielguthaben

- Alles läuft mit Spielguthaben ohne echten Wert. Es gibt keine Einzahlung, keine Auszahlung und keine Wallet.
- Neue Spieler starten mit 100 GRAM und können sich einmal am Tag 25 GRAM holen. Beides änderst du im Admin-Bereich unter „Settings“, Karte „Play balance“. Mit 0 ist es aus.
- Die Daily Box öffnet erst, wenn jemand am selben Tag für 5 GRAM gespielt hat (`freeNeed` in `public/engine.js`).

## Demo der Einzahlung (nur Tester)

- Zu sehen unter „Refill“, aber nur für Admins und Tester. Tester machst du im Admin-Bereich unter „Players“: Spieler antippen, „Make tester“.
- Die Wallet wird über TON Connect wirklich verbunden, aber nur gelesen. Der Code fordert nie eine Zahlung an und speichert keine Adresse auf dem Server.
- „Start demo deposit“ spielt den Ablauf nur vor und schreibt Spielguthaben gut, höchstens 20-mal am Tag.

## Shop

- Der Shop verkauft jedes Gift gegen Spielguthaben. Jeden Tag gibt es drei Angebote mit 15 % Rabatt, pro Spieler je einmal.
- Die Angebote wechseln von selbst um 0 Uhr UTC.

## Admin-Bereich

Profilbild oben links, ganz nach unten, „Admin“.

- **Overview:** Spielerzahlen, Einsätze und wie viel jedes Spiel zurückzahlt.
- **Players:** Spieler suchen und antippen. Dort gibst du Guthaben, Tickets oder Gifts, siehst den Verlauf und kannst sperren. Mit Minus davor ziehst du Guthaben ab.
- **Feedback:** Nachrichten der Spieler lesen und beantworten. Neue kommen auch als Telegram-Nachricht zu dir, Antworten gehen über den Bot an den Spieler.
- **Settings:** Startguthaben, Release-Event, Kanal, Promo-Codes, Preise.

## Release-Event

- Start und Stopp im Admin-Bereich unter „Settings“, Karte „Release event". Es läuft 12 Tage, ein neuer Tag beginnt um 0 Uhr UTC (1 Uhr deutscher Winterzeit).
- Aufgaben und Belohnungen stehen in `public/engine.js` unter `EV`.

## Kanal automatisch bespielen
1. In deinem Kanal: Verwalten, Administratoren, Administrator hinzufügen, `catdropapp_bot`. Nur „Nachrichten posten" anlassen.
2. In der App: Profilbild oben links, Admin, „Settings“, Karte „Channel". Kanalnamen eintragen, Save, dann „Send test post".
3. Kommt der Beitrag an: „Turn on". Ab dann postet der Bot Release-Start, jeden neuen Tag, Giveaway-Gewinner und auf Wunsch neue Promo-Codes.
