// Solo en la web publicada: el juego va cifrado en js/paquete.cif y la clave viaja en el enlace, tras la #
// (lo que va tras la # no llega al servidor). Descifra los módulos y los carga desde memoria.
const aviso = (t) => { const c = document.getElementById("carga"); if (c) c.textContent = t; };
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function arrancar() {
  const clave = location.hash.slice(1);
  if (!clave) return aviso("Falta la clave en el enlace 🔑");
  const r = await fetch(new URL("paquete.cif" + (new URL(import.meta.url).search), import.meta.url));
  const datos = new Uint8Array(await r.arrayBuffer());
  let claro;
  try {
    const k = await crypto.subtle.importKey("raw", b64(clave), "AES-GCM", false, ["decrypt"]);
    claro = await crypto.subtle.decrypt({ name: "AES-GCM", iv: datos.subarray(0, 12) }, k, datos.subarray(12));
  } catch {
    return aviso("La clave del enlace no vale 🔑");
  }
  const { archivos, entrada } = JSON.parse(new TextDecoder().decode(claro));
  // Cada módulo, con sus import ./x.js cambiados por la dirección en memoria del otro (three.js se queda en su sitio)
  const hechas = new Map();
  const direccion = (nombre) => {
    if (hechas.has(nombre)) return hechas.get(nombre);
    const codigo = archivos[nombre].replace(/(["'])\.\/([\w\/.-]+\.js)\1/g, (_, q, otro) =>
      q + (otro.startsWith("three/") ? new URL(otro, import.meta.url).href : direccion(otro)) + q);
    const url = URL.createObjectURL(new Blob([codigo], { type: "text/javascript" }));
    hechas.set(nombre, url);
    return url;
  };
  await import(direccion(entrada));
}
arrancar().catch((e) => aviso("No se ha podido abrir: " + e.message));
