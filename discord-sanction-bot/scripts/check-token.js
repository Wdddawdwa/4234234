const fetch = global.fetch || require('node-fetch');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), override: true });

const token = process.env.DISCORD_TOKEN || '';

function mask(t) {
  if (!t) return '<<empty>>';
  return t.length > 8 ? t.slice(0, 4) + '...' + t.slice(-4) : '<<short>>';
}

console.log('🔍 Token-Validierung läuft...');
console.log('   Token (maskiert):', mask(token));

if (!token) {
  console.error('\n❌ DISCORD_TOKEN ist leer oder nicht in .env gesetzt.');
  console.error('   Bitte setze den Token in .env und versuche es erneut.');
  process.exit(2);
}

if (!/^([A-Za-z0-9_\-]+)\.([A-Za-z0-9_\-]+)\.([A-Za-z0-9_\-]+)$/.test(token)) {
  console.error('\n❌ Token-Format sieht ungültig aus.');
  console.error('   Discord-Tokens haben das Format: XXXXX.YYYYY.ZZZZZ');
  process.exit(2);
}

(async () => {
  try {
    const res = await fetch('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bot ${token}` }
    });

    if (res.status === 200) {
      const data = await res.json();
      console.log('\n✅ Token ist gültig!');
      console.log(`   Bot-User: ${data.username}#${data.discriminator}`);
      console.log(`   Bot-ID: ${data.id}`);
      console.log('\n👉 Du kannst jetzt den Bot starten: npm start');
      process.exit(0);
    } else if (res.status === 401) {
      const text = await res.text();
      console.error('\n❌ Token ist ungültig (HTTP 401 Unauthorized).');
      console.error('   Der Token wurde entweder:');
      console.error('   - Nie generiert / regeneriert');
      console.error('   - Öffentlich geteilt (Discord deaktiviert ihn automatisch)');
      console.error('   - Zurückgesetzt im Developer Portal');
      console.error('\n📝 Lösung:');
      console.error('   1. Gehe zu https://discord.com/developers/applications');
      console.error('   2. Wähle deine App → Bot');
      console.error('   3. Klick "Reset Token" / "Regenerate"');
      console.error('   4. Kopiere den neuen Token');
      console.error('   5. Setze ihn in .env: DISCORD_TOKEN=<neuer_token>');
      console.error('   6. Führe erneut aus: npm run check-token');
      process.exit(1);
    } else {
      const text = await res.text();
      console.error('\n❌ Unerwarteter Fehler bei Token-Validierung.');
      console.error(`   HTTP ${res.status}: ${text.substring(0, 300)}`);
      process.exit(3);
    }
  } catch (e) {
    console.error('\n❌ Fehler beim Verbinden mit Discord API:', e.message || e);
    process.exit(3);
  }
})();
