// uso: node cifra.js datos.json datos.enc.json. La llave es pública, no es un secreto.
const {webcrypto:c}=require('crypto'),fs=require('fs');const s=c.subtle,b=x=>Buffer.from(x).toString('base64');
(async()=>{const [,,i,o]=process.argv,pub='BPRhF/rpUNQXPITBFmRN/LmeeftY9Yh5z6UVEbL/nN3RnBDy9bBJhk4dzxKq0lsY1rFTUq67TP3d3LPtbRfP60s=';const P=await s.importKey('raw',Buffer.from(pub,'base64'),{name:'ECDH',namedCurve:'P-256'},false,[]);
const e=await s.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
const h=await s.digest('SHA-256',await s.deriveBits({name:'ECDH',public:P},e.privateKey,256));
const k=await s.importKey('raw',h,'AES-GCM',false,['encrypt']),iv=c.getRandomValues(new Uint8Array(12));
JSON.parse(fs.readFileSync(i,'utf8'));
fs.writeFileSync(o,JSON.stringify({e:b(await s.exportKey('raw',e.publicKey)),iv:b(iv),c:b(await s.encrypt({name:'AES-GCM',iv},k,fs.readFileSync(i)))}));console.log('cifrado ok')})();
