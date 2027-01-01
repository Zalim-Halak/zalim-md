const express=require('express');
const {default:makeWASocket,useMultiFileAuthState,fetchLatestBaileysVersion}=require('@whiskeysockets/baileys');
const pino=require('pino');
const app=express();
app.use(express.json());
app.get('/',(req,res)=>res.send('ZALIM MD Server Running 👑'));
app.get('/pair',async(req,res)=>{
let num=(req.query.number||'').replace(/[^0-9]/g,'');
if(!num) return res.json({error:'number missing'});
try{
const {state,saveCreds}=await useMultiFileAuthState('./session');
const {version}=await fetchLatestBaileysVersion();
const sock=makeWASocket({version,auth:state,logger:pino({level:'silent'}),printQRInTerminal:false,browser:['ZALIM MD','Chrome','1.0']});
sock.ev.on('creds.update',saveCreds);
let code=await sock.requestPairingCode(num);
res.json({code});
}catch(e){res.json({error:e.message})}
});
app.listen(process.env.PORT||3000,()=>console.log('Running'));
