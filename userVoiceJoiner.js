'use strict';

const { Client: SelfbotClient } = require('discord.js-selfbot-v13');

function getTokens() {
  const list = [
    process.env.TOKEN_1 || '',
    process.env.TOKEN_2 || '',
    process.env.TOKEN_3 || '',
    ...(process.env.USER_TOKENS || '').split(','),
  ];

  return [...new Set(list.map((t) => (t ? t.trim() : '')).filter(Boolean))];
}

async function joinVoiceForToken(token, index, channelId) {
  const client = new SelfbotClient({
    checkUpdate: false,
  });

  async function connectToVoice(channel, attempt = 1) {
    try {
      await client.voice.joinChannel(channel, {
        selfMute: false,
        selfDeaf: false,
        selfVideo: false,
      });
      console.log(`[UserAccount ${index + 1}] بەسترایەوە بە ڤۆیس: ${channel.name}`);
    } catch (err) {
      console.error(`[UserAccount ${index + 1}] هەڵە لە چوونە ناو ڤۆیس (هەوڵی ${attempt}):`, err.message);
      if (attempt < 4 && err.message.includes('Connection not established')) {
        const waitMs = 5000 * attempt;
        console.log(`[UserAccount ${index + 1}] دوای ${waitMs / 1000} چرکە دووبارە هەوڵ دەداتەوە...`);
        setTimeout(() => connectToVoice(channel, attempt + 1), waitMs);
      }
    }
  }

  client.once('ready', async () => {
    console.log(`[UserAccount ${index + 1}] چوویتە ژوورەوە وەک ${client.user.tag}`);

    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isVoice()) {
      console.log(`[UserAccount ${index + 1}] چەناڵی ڤۆیس نەدۆزرایەوە! دڵنیابە CHANNEL_ID ڕاستە و ئەکاونتەکە لە سێرڤەرەکەدایە.`);
      return;
    }

    await connectToVoice(channel);
  });

  client.on('voiceStateUpdate', async (oldState, newState) => {
    if (!client.user || oldState.id !== client.user.id) return;

    if (oldState.channelId === channelId && newState.channelId !== channelId) {
      console.log(`[UserAccount ${index + 1}] لە ڤۆیس چووە دەرەوە، هەوڵی چوونەوەی دەدات...`);
      const channel = await client.channels.fetch(channelId).catch(() => null);
      if (channel && channel.isVoice()) {
        setTimeout(() => connectToVoice(channel), 3000);
      }
    }
  });

  client.login(token).catch((err) => {
    console.error(`[UserAccount ${index + 1}] چوونە ژوورەوە سەرکەوتوو نەبوو:`, err.message);
  });
}

function startUserVoiceJoiners() {
  const channelId = (process.env.CHANNEL_ID || '').trim();
  const tokens = getTokens();

  if (!channelId && tokens.length === 0) {
    return;
  }

  if (!channelId) {
    console.log('[UserVoice] CHANNEL_ID دیاری نەکراوە؛ جۆینکردنی ئەکاونتەکان ڕاگیرا.');
    return;
  }

  if (tokens.length === 0) {
    console.log('[UserVoice] هیچ تۆکنێک (TOKEN_1 / TOKEN_2 / TOKEN_3 / USER_TOKENS) نەدۆزرایەوە.');
    return;
  }

  tokens.forEach((token, i) => {
    setTimeout(() => {
      joinVoiceForToken(token, i, channelId);
    }, i * 7000);
  });
}

module.exports = { startUserVoiceJoiners };
