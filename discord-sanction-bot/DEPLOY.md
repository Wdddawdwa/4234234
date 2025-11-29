# Deployment auf Render.com

## Vorbereitung

1. **GitHub Repository erstellen** (falls noch nicht vorhanden):
   ```powershell
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/dein-username/discord-sanction-bot.git
   git push -u origin main
   ```

## Deployment Schritte

### 1. Render.com Account
- Gehe zu https://render.com
- Registriere dich oder melde dich an
- Verbinde deinen GitHub Account

### 2. Neuen Service erstellen
1. Klicke auf **"New +"** → **"Web Service"**
2. Wähle dein GitHub Repository
3. Render erkennt automatisch die `render.yaml` Konfiguration

### 3. Environment Variables setzen
Füge folgende Umgebungsvariablen hinzu:

```
DISCORD_TOKEN=dein-discord-token
CLIENT_ID=deine-client-id
AUTHORIZED_ROLE_ID=deine-rollen-id
GUILD_ID=deine-server-id
LOGS_CHANNEL_ID=dein-log-kanal-id
```

**WICHTIG:** Verwende die gleichen Werte wie in deiner lokalen `.env` Datei!

### 4. Deploy starten
- Klicke auf **"Create Web Service"**
- Render installiert automatisch die Dependencies und startet den Bot
- Der Bot läuft dauerhaft auf Render

## Bot auf Render aktualisieren

Wenn du Änderungen machst:

```powershell
git add .
git commit -m "Beschreibung der Änderungen"
git push
```

Render deployt automatisch die neue Version!

## Wichtige Hinweise

- **Free Plan**: Der Bot schläft nach 15 Minuten Inaktivität (kein Problem für Discord Bots)
- **Logs ansehen**: Im Render Dashboard unter "Logs"
- **Environment Variables ändern**: Dashboard → Environment → Edit
- **Daten**: `sanctions.json` bleibt auf Render gespeichert (geht bei Neustart verloren - für permanente Speicherung Datenbank empfohlen)

## Troubleshooting

### Bot startet nicht
- Prüfe die Logs im Render Dashboard
- Stelle sicher, dass alle Environment Variables gesetzt sind
- Prüfe ob der Discord Token noch gültig ist

### Bot antwortet nicht
- Prüfe ob die Intents im Discord Developer Portal aktiviert sind
- Prüfe die `AUTHORIZED_ROLE_ID` und `GUILD_ID`

### Änderungen werden nicht übernommen
- Stelle sicher, dass du committed und gepusht hast
- Prüfe im Render Dashboard ob der Deploy erfolgreich war
