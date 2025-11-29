# 🤖 Discord Sanction Bot

Discord.js v14 Bot zur Verwaltung von Sanktionen mit persistenter Speicherung, rollenbasierten Berechtigungen und Render.com Deployment-Unterstützung.

## ✨ Features

- **Sanktionen erstellen** mit Embed-Ansicht und interaktiven Buttons
- **Rollen-basierte Berechtigungen** (nur autorisierte Rolle + Admins)
- **Persistente Speicherung** in `sanctions.json`
- **Demo-Modus** zum lokalen Testen ohne Discord-Token
- **Token-Validierung** vor dem Start
- **Render.com deployment-ready**
- **Deutschsprachige UI**

## 📋 Befehle

| Befehl | Beschreibung | Beispiel |
|--------|--------------|----------|
| `!sanktion @user [Betrag] [Grund]` | Erstellt neue Sanktion | `!sanktion @Max 50000€ Verstoß gegen Regeln` |
| `!sanctions` | Listet alle Sanktionen auf | `!sanctions` |
| `!delete <id>` | Löscht Sanktion nach ID | `!delete 123456789` |

### Buttons
- **✅ Als bezahlt markieren** — Markiert Sanktion als bezahlt (grünes Embed)
- **🗑️ Entfernen** — Löscht Sanktion permanent

## 🚀 Installation & Setup

### Voraussetzungen
- Node.js 18+ ([Download](https://nodejs.org/))
- Discord Bot Account ([Developer Portal](https://discord.com/developers/applications))

### 1. Repository klonen & Dependencies installieren

```powershell
cd C:\Users\Pc1\ansel
git clone <your-repo-url> discord-sanction-bot
cd discord-sanction-bot
npm install
```

### 2. Discord Bot erstellen

1. Gehe zu [Discord Developer Portal](https://discord.com/developers/applications)
2. **New Application** → Name eingeben → **Create**
3. **Bot** → **Add Bot** → **Yes, do it!**
4. **Reset Token** → Token kopieren (⚠️ NICHT teilen!)
5. **Privileged Gateway Intents** aktivieren:
   - ✅ **SERVER MEMBERS INTENT**
   - ✅ **MESSAGE CONTENT INTENT**

### 3. `.env` konfigurieren

```powershell
# Kopiere .env.example zu .env
copy .env.example .env

# Setze Token sicher (PowerShell Helper)
powershell -ExecutionPolicy Bypass -File .\scripts\set-token.ps1
```

Oder bearbeite `.env` manuell:

```env
DISCORD_TOKEN=dein_token_hier
CLIENT_ID=deine_client_id
AUTHORIZED_ROLE_ID=deine_rollen_id
GUILD_ID=optional_server_id
```

**Wie finde ich die IDs?**
- **CLIENT_ID**: Developer Portal → OAuth2 → General Information
- **AUTHORIZED_ROLE_ID**: Discord → Servereinstellungen → Rollen → Rechtsklick auf Rolle → ID kopieren (Developer Mode aktiviert)
- **GUILD_ID**: Discord → Rechtsklick auf Server-Icon → ID kopieren

### 4. Token validieren

```powershell
npm run check-token
```

**Erwartete Ausgabe:**
```
✅ Token ist gültig!
   Bot-User: MeinBot#1234
   Bot-ID: 123456789012345678
```

### 5. Bot einladen

1. Developer Portal → OAuth2 → URL Generator
2. **Scopes**: `bot`
3. **Permissions**: 
   - View Channels
   - Send Messages
   - Read Message History
   - Embed Links
   - Use External Emojis
   - Add Reactions
4. Generated URL kopieren und in Browser öffnen
5. Server auswählen → **Authorize**

### 6. Bot starten

```powershell
npm start
```

**Erfolgreiche Ausgabe:**
```
✅ Bot eingeloggt als MeinBot#1234
🆔 Bot ID: 123456789012345678
📡 Bot ist in 1 Server(n)
```

## 🧪 Demo-Modus (ohne Token)

Teste die Bot-Funktionalität lokal ohne Discord:

```powershell
npm run demo
```

Öffne [http://localhost:3000](http://localhost:3000) — simuliert Sanktionen und Button-Aktionen.

## 🌐 Render.com Deployment

Siehe [RENDER_DEPLOY.md](RENDER_DEPLOY.md) für detaillierte Anweisungen.

**Kurzversion:**
1. Push zu GitHub
2. Render.com → New Web Service → Verbinde Repo
3. Build Command: `npm install`
4. Start Command: `npm start`
5. Setze Environment Variables: `DISCORD_TOKEN`, `CLIENT_ID`, `AUTHORIZED_ROLE_ID`
6. Deploy!

## 🛠️ Entwicklung

### Projekt-Struktur

```
discord-sanction-bot/
├── index.js                  # Haupt-Bot-Code
├── package.json              # Dependencies & Scripts
├── .env                      # Secrets (NICHT committen!)
├── .env.example              # Template
├── sanctions.json            # Persistente Daten (generiert)
├── scripts/
│   ├── check-token.js        # Token-Validierung
│   ├── demo.js               # Lokaler Demo-Server
│   └── set-token.ps1         # PowerShell Token-Helfer
├── README.md                 # Diese Datei
└── RENDER_DEPLOY.md          # Deployment-Guide
```

### NPM Scripts

| Script | Beschreibung |
|--------|--------------|
| `npm start` | Startet den Bot |
| `npm run dev` | Alias für `npm start` |
| `npm run check-token` | Validiert DISCORD_TOKEN |
| `npm run demo` | Startet Demo-Server (Port 3000) |

## ⚠️ Wichtige Sicherheitshinweise

❌ **NIEMALS:**
- Token in Code schreiben
- Token in Discord/Chat posten
- Token auf GitHub pushen
- `.env` committen

✅ **IMMER:**
- Token in `.env` speichern
- `.env` in `.gitignore` haben
- Bei Kompromittierung: Token sofort regenerieren

## 🆘 Troubleshooting

### Bot startet nicht

**Symptom:** `TokenInvalid` Fehler

**Lösung:**
1. Token im Developer Portal regenerieren
2. Neuen Token in `.env` setzen
3. `npm run check-token` ausführen

### "Disallowed intents" Fehler

**Lösung:** Developer Portal → Bot → Privileged Gateway Intents aktivieren:
- SERVER MEMBERS INTENT
- MESSAGE CONTENT INTENT

### Buttons funktionieren nicht

**Ursache:** User hat nicht die autorisierte Rolle

**Lösung:** 
- Überprüfe `AUTHORIZED_ROLE_ID` in `.env`
- User muss diese Rolle haben oder Administrator sein

### Daten gehen nach Render-Deploy verloren

**Ursache:** `sanctions.json` ist auf Ephemeral Storage (wird resettet)

**Lösung:** Migriere zu einer Datenbank (MongoDB Atlas, Render PostgreSQL, etc.)

## 📝 Lizenz

MIT

## 🤝 Support

Bei Problemen:
1. Überprüfe Logs: `npm start`
2. Validiere Token: `npm run check-token`
3. Teste lokal: `npm run demo`

---

**Viel Erfolg mit deinem Bot! 🎉**
