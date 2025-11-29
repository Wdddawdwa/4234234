const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load .env with override to ensure local file takes precedence
dotenv.config({ path: path.join(__dirname, '.env'), override: true });

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
  ],
});

const AUTHORIZED_ROLE_ID = process.env.AUTHORIZED_ROLE_ID;
const GUILD_ID = process.env.GUILD_ID || null;
const LOGS_CHANNEL_ID = process.env.LOGS_CHANNEL_ID || null;
const SANCTIONS_FILE = path.join(__dirname, 'sanctions.json');

// Persistent storage functions
function loadSanctions() {
  try {
    if (fs.existsSync(SANCTIONS_FILE)) {
      return JSON.parse(fs.readFileSync(SANCTIONS_FILE, 'utf8'));
    }
  } catch (e) {
    console.error('Error loading sanctions:', e.message);
  }
  return {};
}

function saveSanctions(data) {
  try {
    fs.writeFileSync(SANCTIONS_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error('Error saving sanctions:', e.message);
  }
}

let sanctions = loadSanctions();

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection:', reason);
});

process.on('uncaughtException', (err) => {
  console.error('❌ Uncaught Exception:', err);
  process.exit(1);
});

client.on('ready', async () => {
  console.log(`✅ Bot eingeloggt als ${client.user.tag}`);
  console.log(`🆔 Bot ID: ${client.user.id}`);
  console.log(`📡 Bot ist in ${client.guilds.cache.size} Server(n)`);
  client.user.setActivity('Sanktionen verwalten', { type: 3 }); // Type 3 = WATCHING
  
  // Register Slash Commands
  await registerCommands();
});

client.on('error', error => {
  console.error('❌ Bot Fehler:', error);
});

client.on('warn', info => {
  console.warn('⚠️ Bot Warnung:', info);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (GUILD_ID && message.guild && message.guild.id !== GUILD_ID) return;
  if (!message.content.startsWith('!')) return;

  const args = message.content.slice(1).split(/ +/);
  const command = args.shift().toLowerCase();

  // Permission check
  const hasRole = message.member?.roles.cache.has(AUTHORIZED_ROLE_ID);
  
  if (!hasRole) {
    return message.reply('❌ Du hast keine Berechtigung für diesen Befehl!');
  }

  // Command: !sanktion @user [price] [reason]
  if (command === 'sanktion' || command === 'sanction') {
    const user = message.mentions.users.first();
    if (!user) {
      return message.reply('❌ Bitte erwähne einen Benutzer: `!sanktion @user [Betrag] [Grund]`');
    }

    // Filter out the mention from args
    const filteredArgs = args.filter(arg => !arg.startsWith('<@'));
    const price = filteredArgs[0] || '50000€';
    const reason = filteredArgs.slice(1).join(' ') || 'Mindestbestand';

    const sanctionId = `${user.id}-${Date.now()}`;
    sanctions[sanctionId] = {
      id: sanctionId,
      userId: user.id,
      userName: user.username,
      userTag: user.tag,
      price: price,
      reason: reason,
      createdAt: new Date().toISOString(),
      paid: false,
      paidAt: null,
    };

    saveSanctions(sanctions);

    const embed = createSanctionEmbed(sanctions[sanctionId]);
    const row = createActionRow(sanctionId);

    await message.channel.send({ embeds: [embed], components: [row] });
    message.reply(`✅ Sanktion erstellt!`);
  }

  // Command: !sanctions (list all)
  if (command === 'sanctions') {
    if (Object.keys(sanctions).length === 0) {
      return message.reply('ℹ️ Keine Sanktionen aktiv.');
    }

    let list = '📋 **Aktive Sanktionen:**\n';
    Object.values(sanctions).forEach((s) => {
      const status = s.paid ? '✅ Bezahlt' : '❌ Offen';
      list += `• **${s.userName}** - ${s.price} - ${status}\n`;
    });

    message.reply(list);
  }

  // Command: !delete [id]
  if (command === 'delete' || command === 'remove') {
    const sanctionId = args[0];
    if (!sanctionId || !sanctions[sanctionId]) {
      return message.reply('❌ Sanktion nicht gefunden! Nutze: `!delete <sanktion-id>`');
    }

    delete sanctions[sanctionId];
    saveSanctions(sanctions);
    message.reply(`✅ Sanktion gelöscht!`);
  }
});

client.on('interactionCreate', async (interaction) => {
  // Handle Slash Commands
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'sanktion') {
      await handleSanktionCommand(interaction);
    }
    return;
  }

  // Handle Buttons
  if (!interaction.isButton()) return;
  if (GUILD_ID && interaction.guildId && interaction.guildId !== GUILD_ID) return;

  const [action, ...idParts] = interaction.customId.split('-');
  const sanctionId = idParts.join('-'); // Reconstruct the full ID
  const sanction = sanctions[sanctionId];

  if (!sanction) {
    return interaction.reply({ content: '❌ Sanktion nicht gefunden!', ephemeral: true });
  }

  // Permission check
  const hasRole = interaction.member?.roles.cache.has(AUTHORIZED_ROLE_ID);

  if (!hasRole) {
    return interaction.reply({ content: '❌ Du hast keine Berechtigung!', ephemeral: true });
  }

  if (action === 'pay') {
    sanction.paid = true;
    sanction.paidAt = new Date().toISOString();
    sanction.paidBy = interaction.user.tag;
    saveSanctions(sanctions);

    const embed = createSanctionEmbed(sanction);
    const row = createActionRow(sanctionId);

    await interaction.message.edit({ embeds: [embed], components: [row] });
    await interaction.reply({ content: `✅ Sanktion als bezahlt markiert!`, ephemeral: true });
    
    // Log to channel
    await logToChannel(`✅ Sanktion für <@${sanction.userId}> wurde als bezahlt markiert von ${interaction.user.tag}`);
  }

  if (action === 'remove') {
    const userName = sanction.userName;
    delete sanctions[sanctionId];
    saveSanctions(sanctions);

    await interaction.message.delete();
    await interaction.reply({ content: `✅ Sanktion entfernt!`, ephemeral: true });
    
    // Log to channel
    await logToChannel(`🗑️ Sanktion für ${userName} wurde entfernt von ${interaction.user.tag}`);
  }
});

async function registerCommands() {
  const commands = [
    new SlashCommandBuilder()
      .setName('sanktion')
      .setDescription('Erstelle eine neue Sanktion')
      .addUserOption(option =>
        option.setName('user')
          .setDescription('Der zu sanktionierende Benutzer')
          .setRequired(true))
      .addStringOption(option =>
        option.setName('betrag')
          .setDescription('Der Betrag der Sanktion')
          .setRequired(false))
      .addStringOption(option =>
        option.setName('grund')
          .setDescription('Der Grund für die Sanktion')
          .setRequired(false))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
  ].map(command => command.toJSON());

  const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

  try {
    console.log('🔄 Registriere Slash Commands...');
    if (GUILD_ID) {
      await rest.put(
        Routes.applicationGuildCommands(process.env.CLIENT_ID, GUILD_ID),
        { body: commands },
      );
      console.log('✅ Slash Commands registriert (Guild)');
    } else {
      await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands },
      );
      console.log('✅ Slash Commands registriert (Global)');
    }
  } catch (error) {
    console.error('❌ Fehler beim Registrieren der Commands:', error);
  }
}

async function handleSanktionCommand(interaction) {
  // Permission check
  const hasRole = interaction.member?.roles.cache.has(AUTHORIZED_ROLE_ID);
  
  if (!hasRole) {
    return interaction.reply({ content: '❌ Du hast keine Berechtigung für diesen Befehl!', ephemeral: true });
  }

  const user = interaction.options.getUser('user');
  const price = interaction.options.getString('betrag') || '50000€';
  const reason = interaction.options.getString('grund') || 'Mindestbestand';

  const sanctionId = `${user.id}-${Date.now()}`;
  sanctions[sanctionId] = {
    id: sanctionId,
    userId: user.id,
    userName: user.username,
    userTag: user.tag,
    price: price,
    reason: reason,
    createdAt: new Date().toISOString(),
    createdBy: interaction.user.tag,
    paid: false,
    paidAt: null,
    paidBy: null,
  };

  saveSanctions(sanctions);

  const embed = createSanctionEmbed(sanctions[sanctionId]);
  const row = createActionRow(sanctionId);

  await interaction.reply({ embeds: [embed], components: [row] });
  
  // Log to channel
  await logToChannel(`📋 Neue Sanktion erstellt für <@${user.id}> von ${interaction.user.tag}\n💰 Betrag: ${price}\n📝 Grund: ${reason}`);
}

async function logToChannel(message) {
  if (!LOGS_CHANNEL_ID) return;
  
  try {
    const channel = await client.channels.fetch(LOGS_CHANNEL_ID);
    if (channel && channel.isTextBased()) {
      await channel.send(message);
    }
  } catch (error) {
    console.error('❌ Fehler beim Senden in Log-Kanal:', error.message);
  }
}

function createSanctionEmbed(sanction) {
  const statusEmoji = sanction.paid ? '✅' : '❌';
  const statusText = sanction.paid ? 'Bezahlt' : 'Offen';
  const statusColor = sanction.paid ? 0x00ff00 : 0xff0000;

  const embed = new EmbedBuilder()
    .setColor(statusColor)
    .setTitle('📋 Sanktion')
    .addFields(
      { name: '👤 Wer', value: `<@${sanction.userId}>`, inline: true },
      { name: '💰 Preis', value: sanction.price, inline: true },
      { name: '◆ Status', value: `${statusEmoji} ${statusText}`, inline: true },
      { name: '📝 Grund', value: sanction.reason, inline: false },
      { name: '🕐 ID', value: `\`${sanction.id.split('-')[0]}\``, inline: true }
    )
    .setFooter({ 
      text: `Erstellt: ${new Date(sanction.createdAt).toLocaleDateString('de-DE', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit' 
      })}` 
    });

  return embed;
}

function createActionRow(sanctionId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`pay-${sanctionId}`)
      .setLabel('Als bezahlt markieren')
      .setStyle(ButtonStyle.Success)
      .setEmoji('✅'),
    new ButtonBuilder()
      .setCustomId(`remove-${sanctionId}`)
      .setLabel('Entfernen')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🗑️')
  );
}

// Token validation
const token = process.env.DISCORD_TOKEN;

function maskToken(t) {
  if (!t) return '<<empty>>';
  return t.length > 8 ? t.slice(0, 4) + '...' + t.slice(-4) : '<<short>>';
}

if (!token) {
  console.error('❌ DISCORD_TOKEN nicht in .env gesetzt. Bitte Token hinzufügen und neu starten.');
  console.error('   Nutze: npm run check-token um den Token zu validieren.');
  process.exit(1);
}

if (!/^([A-Za-z0-9_\-]+)\.([A-Za-z0-9_\-]+)\.([A-Za-z0-9_\-]+)$/.test(token)) {
  console.error('❌ DISCORD_TOKEN Format sieht ungültig aus:', maskToken(token));
  console.error('   Regeneriere den Token im Discord Developer Portal.');
  process.exit(1);
}

console.log('🔑 Verwende Token:', maskToken(token));

// Login
client.login(token).catch(err => {
  if (err && err.code === 'TokenInvalid') {
    console.error('❌ Discord hat den Token abgelehnt (TokenInvalid).');
    console.error('   Regeneriere einen neuen Token im Developer Portal und aktualisiere .env');
    console.error('   Teile den Token NIEMALS öffentlich!');
  } else if (err && err.message && err.message.includes('disallowed intents')) {
    console.error('❌ Discord meldet "disallowed intents".');
    console.error('   Aktiviere im Developer Portal unter Bot → Privileged Gateway Intents:');
    console.error('   - SERVER MEMBERS INTENT');
    console.error('   - MESSAGE CONTENT INTENT');
  } else {
    console.error('❌ Login fehlgeschlagen:', err);
  }
  process.exit(1);
});
