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
- Die App läuft mit Spielguthaben. Echte Ein- und Auszahlungen sind nicht eingebaut.

## Promo-Codes für die Promo Box

- Die Promo Box öffnet sich mit einem Code. Jeder Spieler kann jeden Code einmal nutzen.
- Neue Codes legst du im Admin-Bereich unter „Promo codes" an: Code eintippen, Anzahl eintragen, „Create".
- Der Knopf „Check our community for new codes" öffnet deinen Kanal, sobald du bei Railway die Variable `COMMUNITY_URL` anlegst (Beispiel: `https://t.me/deinkanal`).

## Nichts ist gratis

- Neue Spieler starten mit 0 GRAM und 0 Tickets. Selbst aufladen kann nur der Admin.
- Testern gibst du Guthaben im Admin-Bereich unter „Newest players".
- Die Daily Box öffnet erst, wenn jemand am selben Tag für 5 GRAM gespielt hat (`freeNeed` in `public/engine.js`).

## Release-Event

- Start und Stopp im Admin-Bereich unter „Release event". Es läuft 12 Tage, ein neuer Tag beginnt um 0 Uhr UTC (1 Uhr deutscher Winterzeit).
- Aufgaben und Belohnungen stehen in `public/engine.js` unter `EV`.

## Wallet

- „Connect wallet" verbindet TON-Wallets über TON Connect. Es wird nur die Adresse angezeigt, Zahlungen sind nicht eingebaut.

## NFT-Auszahlung (Testmodus)

- Trag im Admin-Bereich unter „NFT stock“ ein, welche Gifts du wirklich hast. Spieler können nur auszahlen, was im Lager liegt.
- Anfragen stehen unter „NFT requests“. Verschicke das Gift selbst in Telegram und tippe dann auf „Sent“. „Return“ legt es zurück in den Rucksack.

### Backpack-Konto verknüpfen

1. @BotFather: `/mybots`, deinen Bot wählen, **Bot Settings**, **Business Mode** (oder **Secretary Mode**) einschalten.
2. Im Konto @catdropbackpack: Einstellungen, **Telegram Business**, **Chatbots**, deinen Bot eintragen und nur das Ansehen von Gifts erlauben.
3. Im Admin-Bereich steht dann „Linked“. Das Lager aktualisiert sich jede Minute von selbst.

Heißt das Konto anders, leg bei Railway die Variable `BACKPACK` mit dem Nutzernamen an.

## Kanal automatisch bespielen
1. In deinem Kanal: Verwalten, Administratoren, Administrator hinzufügen, `catdropapp_bot`. Nur „Nachrichten posten" anlassen.
2. In der App: Profilbild oben links, Admin, Karte „Channel". Kanalnamen eintragen, Save, dann „Send test post".
3. Kommt der Beitrag an: „Turn on". Ab dann postet der Bot Release-Start, jeden neuen Tag, Giveaway-Gewinner und auf Wunsch neue Promo-Codes.
