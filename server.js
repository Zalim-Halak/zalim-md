const express = require('express');
const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const app = express();
const PORT = process.env.PORT || 3000;
const OWNER = '9647869407396';
const BOT_NAME = 'ZALIM-MD';
app.use((req,res,next)=>{ res.header('Access-Control-Allow-Origin','*'); next(); });
app.get('/',(req,res)=>res.send('ZALIM-MD Online ✅'));
app.get('/pair', async (req,res)=>{
  let number = (req.query.number||'').replace(/[^0-9]/g,'');
  if(!number) return res.json({error:'number missing'});
  try{
    const {state, saveCreds} = await useMultiFileAuthState('./sessions2/'+number);
    const {version} = await fetchLatestBaileysVersion();
    const sock = makeWASocket({version, auth:state, logger:pino({level:'silent'}), printQRInTerminal:false, browser:[BOT_NAME,'Chrome','1.0.0']});
    sock.ev.on('creds.update', saveCreds);
    await new Promise(r=>setTimeout(r,2500));
    const code = await sock.requestPairingCode(number);
    res.json({code});
    sock.ev.on('messages.upsert', async({messages})=>{
      const msg=messages[0]; if(!msg.message||msg.key.fromMe) return;
      const from=msg.key.remoteJid; const sender=from.split('@')[0];
      const text=msg.message.conversation||msg.message.extendedTextMessage?.text||'';
      if(sender !== OWNER) return;
      if(text==='.ping') await sock.sendMessage(from,{text:'🏓 Pong! '+BOT_NAME+' Online ✅ مدیر: ته یې!'});
      if(text==='.menu') await sock.sendMessage(from,{text:'👑 *'+BOT_NAME+' MENU*\n\n.ping - چیک\n.menu - مینو\nمدیر: 9647869407396'});
    });
  }catch(e){ res.json({error:e.message}); }
});
app.listen(PORT,()=>console.log('Running '+BOT_NAME));
