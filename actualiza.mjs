// Trae resultados de Meta (sin gasto ni costos), los cifra y escribe datos.enc.json. El registro es público: no imprimir cifras.
import { webcrypto as c } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const TOKEN = process.env.META_TOKEN, CUENTA = (process.env.META_ACCOUNT_ID || '').replace(/\D/g, '');
if (!TOKEN || !CUENTA) { console.log('Faltan los secretos META_TOKEN o META_ACCOUNT_ID; no se actualiza.'); process.exit(0); }
const API = process.env.META_API || 'https://graph.facebook.com';
const PUB = 'BPRhF/rpUNQXPITBFmRN/LmeeftY9Yh5z6UVEbL/nN3RnBDy9bBJhk4dzxKq0lsY1rFTUq67TP3d3LPtbRfP60s=';
const ahora = new Date(Date.now() - 5 * 36e5).toISOString(), hoy = ahora.slice(0, 10);
const FIN = '2027-01-31';
if (hoy > '2027-02-02') { console.log('La campaña ya terminó.'); process.exit(0); }
const rango = JSON.stringify({ since: '2026-12-24', until: hoy < FIN ? hoy : FIN });
const n = x => Math.trunc(Number(x || 0));
async function pide(extra) {
  const q = new URLSearchParams({ time_range: rango, limit: '500', ...extra });
  let url = `${API}/act_${CUENTA}/insights?${q}`, filas = [];
  while (url) {
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + TOKEN } });
    const j = await r.json();
    if (!r.ok) throw new Error(`Meta respondió ${r.status}, código ${j?.error?.code ?? '?'} (${extra.breakdowns || extra.level})`);
    filas.push(...j.data); url = j.paging?.next || null;
  }
  return filas;
}
async function estados() {
  const q = new URLSearchParams({ fields: 'name,effective_status', limit: '200' });
  const r = await fetch(`${API}/act_${CUENTA}/ads?${q}`, { headers: { Authorization: 'Bearer ' + TOKEN } }), j = await r.json();
  if (!r.ok) throw new Error(`Meta respondió ${r.status} (estados)`);
  return j.data;
}
const acc = (r, ...t) => { for (const k of t) { const a = (r.actions || []).find(x => x.action_type === k); if (a) return n(a.value); } return 0; };
const cli = r => acc(r, 'link_click');
const F = 'impressions,reach,actions';
const NA = 'ad_name,impressions,actions';
const [[T], anuncios, conj, dias, edad, region, ubic, aEdad, aReg, aRed, lista] = await Promise.all([
  pide({ level: 'account', fields: F }), pide({ level: 'ad', fields: 'ad_name,impressions,reach,actions,video_thruplay_watched_actions' }),
  pide({ level: 'adset', fields: 'results' }), pide({ level: 'account', fields: F, breakdowns: 'publisher_platform', time_increment: '1' }),
  pide({ level: 'account', fields: F, breakdowns: 'age,gender' }), pide({ level: 'account', fields: F, breakdowns: 'region' }),
  pide({ level: 'account', fields: F, breakdowns: 'publisher_platform,platform_position' }),
  pide({ level: 'ad', fields: NA, breakdowns: 'age,gender' }), pide({ level: 'ad', fields: NA, breakdowns: 'region' }), pide({ level: 'ad', fields: NA, breakdowns: 'publisher_platform' }), estados()]);
if (!T) throw new Error('Meta no devolvió resultados');
const D = {}, E = {}, Z = {};
for (const r of dias) { const d = D[r.date_start] ??= { d: r.date_start, ig: [0, 0], fb: [0, 0], ot: [0, 0] }, k = { instagram: 'ig', facebook: 'fb' }[r.publisher_platform] || 'ot'; d[k][0] += n(r.impressions); d[k][1] += cli(r); }
for (const r of edad) { if (/unknown/i.test(r.age)) continue; const e = E[r.age] ??= { e: r.age, m: [0, 0], h: [0, 0], n: [0, 0] }, k = { female: 'm', male: 'h' }[r.gender] || 'n'; e[k][0] += n(r.impressions); e[k][1] += cli(r); }
const FX = { 'Distrito Especial': 'Bogotá', Atlantico: 'Atlántico', Bolivar: 'Bolívar', Boyaca: 'Boyacá', Caqueta: 'Caquetá', Choco: 'Chocó', Cordoba: 'Córdoba', Guainia: 'Guainía', Narino: 'Nariño', Quindio: 'Quindío', 'San Andres y Providencia': 'San Andrés y Providencia', Vaupes: 'Vaupés' };
const pieza = s => s.startsWith('Carrusel destinos') || s.startsWith('Carrusel de destinos') ? 'Carrusel de destinos' : s.startsWith('Reel comercial 35') ? 'Reel de 35 segundos' : s.split(' | ')[0];
for (const a of anuncios) { const p = Z[pieza(a.ad_name)] ??= [0, 0]; p[0] += n(a.impressions); p[1] += cli(a); }
let imp = n(T.impressions), clt = cli(T);
const suma = i => Object.values(Z).reduce((x, v) => x + v[i], 0), C = Z['Carrusel de destinos'] ??= [0, 0];
C[0] += Math.max(0, imp - suma(0)); C[1] += Math.max(0, clt - suma(1));
const version = s => ({ Alcance: 'Campaña de alcance', IG: 'Tráfico, Instagram', FB: 'Tráfico, Facebook' })[s.split(' | ').pop()] || 'Tráfico, primera versión';
const A = {}, pz = nm => A[pieza(nm)] ??= { n: pieza(nm), est: 'Pausado', imp: 0, cli: 0, int: 0, thr: 0, obj: [0, 0, 0], ver: [], red: { ig: [0, 0], fb: [0, 0], ot: [0, 0] }, edad: {}, reg: {} };
for (const a of lista) { if (!a.name.includes(' | ')) continue; const q = pz(a.name); if (a.effective_status === 'ACTIVE') q.est = 'Activo'; else if (['PENDING_REVIEW', 'IN_PROCESS', 'PREAPPROVED'].includes(a.effective_status) && q.est !== 'Activo') q.est = 'En revisión'; }
for (const a of anuncios) { const q = pz(a.ad_name); q.imp += n(a.impressions); q.cli += cli(a); q.int += acc(a, 'post_reaction') + acc(a, 'onsite_conversion.post_save') + acc(a, 'post') + acc(a, 'comment'); q.thr += n(a.video_thruplay_watched_actions?.[0]?.value); if (n(a.reach)) q.ver.push([version(a.ad_name), n(a.impressions), n(a.reach)]); if (a.ad_name.includes('| Alcance')) q.obj[0] += n(a.impressions); else { q.obj[1] += cli(a); q.obj[2] += n(a.impressions); } }
for (const r of aRed) { const v = pz(r.ad_name).red[{ instagram: 'ig', facebook: 'fb' }[r.publisher_platform] || 'ot']; v[0] += n(r.impressions); v[1] += cli(r); }
for (const r of aEdad) { if (/unknown/i.test(r.age) || !['male', 'female'].includes(r.gender)) continue; const v = pz(r.ad_name).edad[r.age] ??= [0, 0, 0, 0], o = r.gender === 'female' ? 0 : 2; v[o] += n(r.impressions); v[o + 1] += cli(r); }
for (const r of aReg) { if (r.region === 'Unknown') continue; const v = pz(r.ad_name).reg[FX[r.region] || r.region] ??= [0, 0]; v[0] += n(r.impressions); v[1] += cli(r); }
for (const q of Object.values(A)) { if (q.n === 'Carrusel de destinos') { q.obj[1] += C[1] - q.cli; q.obj[2] += C[0] - q.imp; [q.imp, q.cli] = C; } q.edad = Object.entries(q.edad).sort().map(([k, v]) => [k, ...v]); q.reg = Object.entries(q.reg).map(([k, v]) => [k, ...v]).sort((a, b) => b[1] - a[1]); }
let vis = 0;
for (const r of conj) for (const x of [].concat(r.results || [])) if (/visit/.test(x.indicator || '')) for (const v of x.values || []) vis += n(v.value);
const DD = Object.values(D).sort((a, b) => a.d < b.d ? -1 : 1), tot = i => DD.reduce((x, d) => x + d.ig[i] + d.fb[i] + d.ot[i], 0);
clt = Math.max(clt, tot(1));
if (!(imp > 0) || Math.abs(tot(0) - imp) / imp > .05) throw new Error('Los días no cuadran con el total; no se actualiza');
const seg = (T.actions || []).filter(a => /instagram.*follow/.test(a.action_type)).reduce((x, a) => Math.max(x, n(a.value)), 0);
const sal = { corte: ahora.slice(0, 16) + ':00-05:00',
  total: { imp, per: n(T.reach), cli: clt, vis, seg: [seg, acc(T, 'like')], int: acc(T, 'post_reaction') + acc(T, 'onsite_conversion.post_save') + acc(T, 'post') + acc(T, 'comment') },
  dias: DD, edad: Object.values(E).sort((a, b) => a.e < b.e ? -1 : 1),
  regiones: region.filter(r => r.region !== 'Unknown').map(r => [FX[r.region] || r.region, n(r.impressions), cli(r), n(r.reach)]).sort((a, b) => b[1] - a[1]),
  piezas: Object.entries(Z).map(([k, v]) => [k, ...v]).sort((a, b) => b[1] - a[1]),
  ubic: ubic.filter(r => n(r.impressions) >= 100).map(r => [r.publisher_platform, r.platform_position, n(r.impressions), cli(r)]), canales: {}, anuncios: Object.values(A).sort((a, b) => b.imp - a.imp) };
if (!vis) console.log('Aviso: no llegaron las visitas al perfil.');
if (!seg) console.log('Aviso: no llegaron los seguidores de Instagram.');
const s = c.subtle, b = x => Buffer.from(x).toString('base64'), curva = { name: 'ECDH', namedCurve: 'P-256' };
const P = await s.importKey('raw', Buffer.from(PUB, 'base64'), curva, false, []), e = await s.generateKey(curva, true, ['deriveBits']);
const k = await s.importKey('raw', await s.digest('SHA-256', await s.deriveBits({ name: 'ECDH', public: P }, e.privateKey, 256)), 'AES-GCM', false, ['encrypt']);
const iv = c.getRandomValues(new Uint8Array(12));
writeFileSync('datos.enc.json', JSON.stringify({ e: b(await s.exportKey('raw', e.publicKey)), iv: b(iv), c: b(await s.encrypt({ name: 'AES-GCM', iv }, k, Buffer.from(JSON.stringify(sal)))) }));
console.log('Datos cifrados y listos.');
