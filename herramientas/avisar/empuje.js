// Avisos web cifrados de extremo a extremo (RFC 8291 y 8188) y firmados (VAPID, RFC 8292), solo con WebCrypto y sin dependencias.
const T = new TextEncoder(), S = crypto.subtle;
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const de64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const junta = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const EC = { name: 'ECDH', namedCurve: 'P-256' };
async function hkdf(sal, clave, info, n) {
  const k = await S.importKey('raw', clave, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await S.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8));
}
// par y sal solo se pasan en las pruebas: en cada aviso son nuevos
export async function cifrar(texto, { p256dh, auth }, par, sal = crypto.getRandomValues(new Uint8Array(16))) {
  par ||= await S.generateKey(EC, true, ['deriveBits']);
  const suya = de64(p256dh), mia = new Uint8Array(await S.exportKey('raw', par.publicKey));
  const comun = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: await S.importKey('raw', suya, EC, false, []) }, par.privateKey, 256));
  const base = await hkdf(de64(auth), comun, junta(T.encode('WebPush: info\0'), suya, mia), 32);
  const clave = await S.importKey('raw', await hkdf(sal, base, T.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const nonce = await hkdf(sal, base, T.encode('Content-Encoding: nonce\0'), 12);
  const cuerpo = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv: nonce }, clave, junta(T.encode(texto), new Uint8Array([2]))));
  return junta(sal, new Uint8Array([0, 0, 16, 0, mia.length]), mia, cuerpo);
}
const FIRMA = { name: 'ECDSA', namedCurve: 'P-256' };
export async function nuevasClaves() {
  const k = await S.generateKey(FIRMA, true, ['sign']);
  return { publica: b64(await S.exportKey('raw', k.publicKey)), privada: await S.exportKey('jwk', k.privateKey) };
}
export async function firmar(direccion, { publica, privada }, quien, ahora = Date.now()) {
  const j = o => b64(T.encode(JSON.stringify(o)));
  const texto = `${j({ typ: 'JWT', alg: 'ES256' })}.${j({ aud: new URL(direccion).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: quien })}`;
  const k = await S.importKey('jwk', privada, FIRMA, false, ['sign']);
  return `vapid t=${texto}.${b64(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, T.encode(texto)))}, k=${publica}`;
}
// Devuelve 'bien', 'muerto' (ese móvil ya no recibe avisos) o 'mal' (se puede repetir)
export async function enviar(movil, aviso, claves, quien) {
  try {
    const r = await fetch(movil.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000), body: await cifrar(JSON.stringify({ ...aviso, ttl: undefined }), movil),
      headers: { authorization: await firmar(movil.endpoint, claves, quien), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(aviso.ttl || 86400), urgency: 'high' } });
    if (!r.ok) console.error('aviso', new URL(movil.endpoint).host, r.status, (await r.text()).slice(0, 200)); else await r.body?.cancel();
    return r.ok ? 'bien' : r.status === 404 || r.status === 410 ? 'muerto' : 'mal';
  } catch (e) { console.error('aviso', e.name); return 'mal'; }
}
// Qué se dice. t: lo que ha dado avisos_tomar
const nombres = l => l.length < 3 ? l.join(' y ') : `${l[0]}, ${l[1]} y ${l.length - 2} más`;
export function redactar({ avisos, esperan }) {
  const r = [], de = t => avisos.filter(a => a.tipo === t), ids = l => l.map(a => a.id);
  if (de('puerta').length) r.push({ ids: ids(de('puerta')), aviso: esperan.length ? { t: `${nombres(esperan)} ${esperan.length > 1 ? 'están' : 'está'} en la puerta`, b: esperan.length > 1 ? 'Toca para decidir quién pasa.' : 'Toca para dejarle pasar o no.', ir: 'gente', tag: 'puerta' } : null });
  const k = de('ranking'); if (k.length) r.push({ ids: ids(k), aviso: { t: `${nombres(k.map(a => a.nombre))} ${k.length > 1 ? 'entran' : 'entra'} en el ranking`, b: 'Mira cómo va la cosa en Amigos.', ir: 'amigos', tag: 'ranking-' + k[0].id } });
  for (const a of de('dia')) r.push({ ids: [a.id], movil: a.movil, aviso: { t: `Hoy la app va de ${a.texto}`, b: 'Ábrela y verás.', ir: 'barra', tag: 'dia' } });
  // texto: los días que van, y «ayer» si lo que falta es ayer. A las tres horas ya no viene a cuento
  for (const a of de('racha')) { const [n, ayer] = a.texto.split(' '), dias = `${n} ${n === '1' ? 'día' : 'días'}`; r.push({ ids: [a.id], movil: a.movil, aviso: { ...(ayer ? { t: `Salva tu racha de ${dias}`, b: 'Ayer se quedó sin apuntar. Si no bebiste, dilo y listo.' } : { t: `Llevas ${dias} de racha`, b: 'Falta apuntar hoy. Si no has bebido, también cuenta.' }), ir: 'barra', tag: 'racha', ttl: 10800 } }); }
  for (const a of de('prueba')) r.push({ ids: [a.id], movil: a.movil, aviso: { t: 'Avisos activados', b: a.texto === 'racha' ? 'Así te recordaré la racha, solo si te falta el día.' : 'Así te llegarán cuando alguien quiera entrar.', ir: a.texto === 'racha' ? 'barra' : 'gente', tag: 'prueba' } });
  return r;
}
