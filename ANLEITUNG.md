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
Einzelne Preise änderst du im Admin-Bereich. Die Box-Chancen passen sich automatisch an.

## Wichtig
- Lass in Railway nur **eine** Instanz laufen (Replicas: 1), sonst laufen die Spiele auseinander.
- Die App läuft mit Spielguthaben. Echte Ein- und Auszahlungen sind nicht eingebaut.

## Promo-Codes für die Free Box

- Die Free Box öffnet sich mit einem Code. Jeder Spieler kann jeden Code einmal nutzen.
- Neue Codes legst du im Admin-Bereich unter „Promo codes" an: Code eintippen, Anzahl eintragen, „Create".
- Zum Start gibt es den Code `WELCOME` (1000 Mal nutzbar).
- Der Knopf „Check our community for new codes" öffnet deinen Kanal, sobald du bei Railway die Variable `COMMUNITY_URL` anlegst (Beispiel: `https://t.me/deinkanal`).
