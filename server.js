const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

let sock = null;
let isConnecting = false;

async function startBot() {
    if (isConnecting) return;
    isConnecting = true;

    const { state, saveCreds } = await useMultiFileAuthState('./auth');
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        browser: ['ZALIM-MD', 'Chrome', '1.0.0'],
        syncFullHistory: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            isConnecting = false;
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Connection closed, reconnecting...', shouldReconnect);
            if (shouldReconnect) {
                setTimeout(startBot, 3000);
            } else {
                console.log('Logged out! Delete auth folder');
                fs.rmSync('./auth', { recursive: true, force: true });
                setTimeout(startBot, 3000);
            }
        } else if (connection === 'open') {
            console.log('✅ ZALIM-MD CONNECTED!');
            isConnecting = false;
        }
    });

    // ستا بوټ کمانډونه دلته
    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || '';
        const from = msg.key.remoteJid;
        if (text === '.ping') {
            await sock.sendMessage(from, { text: '🏓 Pong! ZALIM-MD Online ✅' });
        }
    });
}

app.get('/', (req, res) => {
    res.send('<h1>ZALIM-MD Online ✅</h1><p>Use /pair?number=937XXXXXXXXX</p>');
});

app.get('/pair', async (req, res) => {
    let number = req.query.number;
    if (!number) return res.send({ error: 'Number missing! Use /pair?number=937XXXXXXXXX' });
    number = number.replace(/[^0-9]/g, '');

    try {
        if (!sock) await startBot();
        // لږ صبر وکړه تر څو ساکټ جوړ شي
        await new Promise(r => setTimeout(r, 2000));
        
        const code = await sock.requestPairingCode(number);
        console.log('Pairing Code for', number, ':', code);
        res.send(`<h1 style="font-size:50px;text-align:center;margin-top:100px;">Your Code: ${code}</h1><p style="text-align:center;">Enter this in WhatsApp > Linked Devices within 30 seconds!</p>`);
    } catch (e) {
        console.log('Pair Error:', e);
        res.send({ error: 'Failed, try again in 10 seconds', details: e.message });
    }
});

app.listen(PORT, () => {
    console.log('Server running on', PORT);
    startBot();
});
