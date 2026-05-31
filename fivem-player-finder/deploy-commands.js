const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

const commands = [
  new SlashCommandBuilder()
    .setName('findplayer')
    .setDescription('Cari player FiveM')
    .addStringOption(option =>
      option.setName('name').setDescription('Nama player').setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName('count')
    .setDescription('Jumlah player terdeteksi'),
  new SlashCommandBuilder()
    .setName('status')
    .setDescription('Status bot')
].map(c => c.toJSON());

const rest = new REST({ version: '10' }).setToken(TOKEN);

rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands })
  .then(() => console.log('Slash commands deployed'))
  .catch(console.error);
