/** Links do Google Maps (abrem no celular do instalador sem precisar de chave de API). */
export function mapsSearchUrl(address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** Rota do dia: sai da empresa, passa pelas paradas na ordem e termina na última. */
export function mapsRouteUrl(origin: string | null | undefined, stops: string[]) {
  const list = stops.map((s) => s.trim()).filter(Boolean);
  if (!list.length) return null;
  const dest = list[list.length - 1];
  const waypoints = list.slice(0, -1);
  const p = new URLSearchParams({ api: "1", destination: dest, travelmode: "driving" });
  if (origin?.trim()) p.set("origin", origin.trim());
  if (waypoints.length) p.set("waypoints", waypoints.join("|"));
  return `https://www.google.com/maps/dir/?${p.toString()}`;
}

/** Link do WhatsApp para avisar o cliente (só números; adiciona 55 se faltar). */
export function whatsappUrl(phone: string | null | undefined, text: string) {
  let n = (phone ?? "").replace(/\D/g, "");
  if (!n) return null;
  if (n.length <= 11) n = `55${n}`;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

export function customerAddress(c: { address: string | null; city: string | null; state: string | null }) {
  return [c.address, [c.city, c.state].filter(Boolean).join(" - ")].filter(Boolean).join(", ");
}
