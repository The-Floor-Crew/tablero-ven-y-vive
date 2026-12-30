// Trae resultados de TikTok (sin gasto ni costos), los cifra y escribe tiktok.enc.json. El registro es público: no imprimir cifras.
import { cifra } from './cifrar.mjs';
const TOKEN = process.env.TIKTOK_TOKEN, CUENTA = (process.env.TIKTOK_ADVERTISER_ID || '').replace(/\D/g, '');
if (!TOKEN || !CUENTA) { console.log('::warning::Faltan los secretos TIKTOK_TOKEN o TIKTOK_ADVERTISER_ID; TikTok no se actualiza.'); process.exit(0); }
const API = process.env.TIKTOK_API || 'https://business-api.tiktok.com';
const ahora = new Date(Date.now() - 5 * 36e5).toISOString(), hoy = ahora.slice(0, 10);
const INICIO = '2026-12-24', FIN = '2027-01-31';
if (hoy > '2027-02-02') { console.log('La campaña ya terminó.'); process.exit(0); }
const HASTA = hoy < FIN ? hoy : FIN;
const n = x => Math.trunc(Number(x) || 0);
const METRICAS = ['impressions', 'reach', 'clicks', 'video_play_actions', 'video_views_p100', 'likes', 'comments', 'shares', 'follows', 'profile_visits'];
async function pide(nivel, dimensiones, metricas, desde, hasta) {
  const filas = [];
  for (let page = 1, total = 1; page <= total; page++) {
    const q = new URLSearchParams({ advertiser_id: CUENTA, report_type: 'BASIC', service_type: 'AUCTION', data_level: nivel, dimensions: JSON.stringify(dimensiones), metrics: JSON.stringify(metricas), start_date: desde, end_date: hasta, page, page_size: 1000 });
    const r = await fetch(`${API}/open_api/v1.3/report/integrated/get/?${q}`, { headers: { 'Access-Token': TOKEN } });
    const j = await r.json().catch(() => ({}));
    // TikTok responde 200 también cuando hay error; lo que vale es "code"
    if (!r.ok || j.code !== 0) throw new Error(`TikTok respondió ${r.status}, código ${j.code ?? '?'} (${nivel})`);
    filas.push(...j.data.list); total = j.data.page_info.total_page;
  }
  return filas;
}
// Por día, TikTok acepta máximo 30 días en cada consulta
const suma = (d, k) => new Date(Date.parse(d) + k * 864e5).toISOString().slice(0, 10);
const tramos = [];
for (let d = INICIO; d <= HASTA; d = suma(d, 30)) tramos.push([d, suma(d, 29) < HASTA ? suma(d, 29) : HASTA]);
const res = m => ({ imp: n(m.impressions), per: n(m.reach), cli: n(m.clicks), rep: n(m.video_play_actions), com: n(m.video_views_p100), int: n(m.likes) + n(m.comments) + n(m.shares), seg: n(m.follows), vis: n(m.profile_visits) });
const [tot, anuncios, ...dias] = await Promise.all([
  pide('AUCTION_ADVERTISER', ['advertiser_id'], METRICAS, INICIO, HASTA),
  pide('AUCTION_AD', ['ad_id'], ['ad_name', 'campaign_name', ...METRICAS], INICIO, HASTA),
  ...tramos.map(([a, b]) => pide('AUCTION_ADVERTISER', ['advertiser_id', 'stat_time_day'], METRICAS, a, b))]);
const total = res(tot[0]?.metrics || {});
const DD = dias.flat().map(r => ({ d: r.dimensions.stat_time_day.slice(0, 10), ...res(r.metrics) })).filter(d => d.imp).sort((a, b) => a.d < b.d ? -1 : 1);
const sd = DD.reduce((x, d) => x + d.imp, 0);
if (Math.abs(sd - total.imp) > total.imp * .05) throw new Error('Los días no cuadran con el total; TikTok no se actualiza');
await cifra({ corte: ahora.slice(0, 16) + ':00-05:00', total, dias: DD,
  anuncios: anuncios.filter(r => n(r.metrics.impressions)).map(r => ({ n: r.metrics.ad_name, camp: r.metrics.campaign_name, ...res(r.metrics) })).sort((a, b) => b.imp - a.imp) }, 'tiktok.enc.json');
console.log(total.imp ? 'Datos de TikTok cifrados y listos.' : 'TikTok conectado, pero la cuenta todavía no tiene resultados.');
