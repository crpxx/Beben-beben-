// Función «avisar» de Supabase: manda los avisos pendientes: a quien lleva la lista, y la racha a quien la pide. La llama la base de datos (supabase-7-avisos.sql y supabase-9-rachas.sql).
// Aquí no hay ninguna clave: las de firmar se crean solas la primera vez y se quedan en una tabla cerrada de Supabase.
import { enviar, nuevasClaves, redactar } from './empuje.js';
const URL_BASE = Deno.env.get('SUPABASE_URL');
const CLAVE = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const QUIEN = 'https://crpxx.github.io/Beben-beben-/'; // con quién hablar si algo va mal, lo pide la norma
async function pedir(que, datos) {
  const r = await fetch(`${URL_BASE}/rest/v1/rpc/avisos_${que}`, { method: 'POST', headers: { apikey: CLAVE, 'content-type': 'application/json' }, body: JSON.stringify(datos) });
  if (!r.ok) throw new Error(`avisos_${que}: ${r.status}`);
  return await r.json();
}
async function repartir(ficha, claves, ya) {
  const t = await pedir('tomar', { ficha, ya }), hechos = [], muertos = new Set();
  for (const { ids, movil, aviso } of redactar(t)) {
    // Lo que es para un móvil va solo a ese. Lo demás, a los de quien lleva la lista
    const a = !aviso ? [] : movil ? (t.propios || t.moviles).filter(m => m.id === movil) : t.moviles;
    const r = await Promise.all(a.map(m => enviar(m, aviso, claves, QUIEN).then(x => { if (x === 'muerto') muertos.add(m.id); return x; })));
    // Si no ha llegado a ninguno por un fallo pasajero, se queda pendiente y se repite más tarde
    if (r.includes('bien') || !r.includes('mal')) hechos.push(...ids);
  }
  if (hechos.length || muertos.size) await pedir('fin', { ficha, hechos, muertos: [...muertos] });
}
Deno.serve(async req => {
  const ficha = req.headers.get('x-ficha') || '';
  if (!/^[0-9a-f]{64}$/.test(ficha)) return new Response(null, { status: 401 });
  try {
    let claves = await pedir('claves', { ficha });
    if (claves.falta) claves = await pedir('claves', { ficha, nuevas: await nuevasClaves() });
    if (!claves.publica) return new Response(null, { status: 401 });
    // La prueba y los días salen ya. Lo demás espera un poco, para que varios a la vez sean un solo aviso
    EdgeRuntime.waitUntil((async () => {
      await repartir(ficha, claves, true); await new Promise(r => setTimeout(r, 12000)); await repartir(ficha, claves, false);
    })().catch(e => console.error(e.message)));
    return new Response(null, { status: 202 });
  } catch (e) { console.error(e.message); return new Response(null, { status: 500 }); }
});
