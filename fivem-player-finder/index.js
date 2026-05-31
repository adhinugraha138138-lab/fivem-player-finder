const {
  Client,
  GatewayIntentBits,
  EmbedBuilder
} = require('discord.js');

const axios = require('axios');
const Database = require('better-sqlite3');

const TOKEN = process.env.TOKEN;

const db = new Database('players.db');

db.exec(`
CREATE TABLE IF NOT EXISTS players (
  name TEXT,
  server TEXT,
  endpoint TEXT,
  lastSeen TEXT
);
`);

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

async function scanServers() {
  try {
    const res = await axios.get(
      'https://servers-frontend.fivem.net/api/servers/streamRedir/'
    );

    const servers = Object.values(res.data);

    const indo = servers.filter(s =>
      s.locale === 'id-ID' ||
      s.hostname?.toLowerCase().includes('indo') ||
      s.hostname?.toLowerCase().includes('indonesia')
    );

    db.prepare(`DELETE FROM players`).run();

    for (const server of indo) {
      try {
        const endpoint = server.connectEndPoints?.[0];
        if (!endpoint) continue;

        const players = await axios.get(
          `http://${endpoint}/players.json`,
          { timeout: 5000 }
        );

        for (const p of players.data) {
          db.prepare(`
          INSERT INTO players(name, server, endpoint, lastSeen)
          VALUES (?, ?, ?, datetime('now'))
          `).run(p.name, server.hostname, endpoint);
        }
      } catch {}
    }

    console.log('Scan selesai');
  } catch (e) {
    console.log(e.message);
  }
}

client.once('ready', async () => {
  console.log(`Bot online: ${client.user.tag}`);
  await scanServers();
  setInterval(scanServers, 120000);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'findplayer') {
    const name = interaction.options.getString('name');

    const rows = db.prepare(`
      SELECT * FROM players
      WHERE name LIKE ?
      LIMIT 10
    `).all(`%${name}%`);

    if (!rows.length) {
      return interaction.reply('Player tidak ditemukan.');
    }

    const embed = new EmbedBuilder()
      .setTitle('FiveM Player Finder Indonesia')
      .setDescription(rows.map(r =>
        `**${r.name}**\n${r.server}\n${r.endpoint}`
      ).join('\n\n'));

    return interaction.reply({ embeds: [embed] });
  }

  if (interaction.commandName === 'count') {
    const row = db.prepare('SELECT COUNT(*) as total FROM players').get();
    return interaction.reply(`Total player terdeteksi: ${row.total}`);
  }

  if (interaction.commandName === 'status') {
    return interaction.reply('Bot online. Scan tiap 2 menit.');
  }
});

client.login(TOKEN);
