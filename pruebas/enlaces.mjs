// Busca enlaces rotos. Ejecutar: node pruebas/enlaces.mjs
// Algunas webs rechazan a los robots (403): eso no cuenta como roto, solo 404, 410 o que el sitio no exista.
import { readFileSync } from "node:fs";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
const portales = [
  "https://www.stekkies.com/en/",
  "https://www.pararius.com/pisos/amsterdam/0-1500/1-alcobas/40m2",
  "https://www.pararius.com/pisos/amsterdam/cuarto-sitio/0-900",
  "https://www.funda.nl/zoeken/huur?selected_area=amsterdam&price=0-1500",
  "https://kamernet.nl/en/for-rent/properties-amsterdam?searchCategories=2,4&radius=1&maxRent=15&minSize=19",
  "https://kamernet.nl/en/for-rent/room-amsterdam?radius=1&maxRent=9",
  "https://rentola.nl/en/rent?location=amsterdam&property_types=apartment,studio,house&rent=0-1500&size=40",
  "https://ikwilhuren.nu/aanbod/",
  "https://www.123wonen.nl/huurwoningen/in/amsterdam",
  "https://www.nederwoon.nl/search?city=Amsterdam",
  "https://vbtverhuurmakelaars.nl/huurwoningen-amsterdam",
  "https://vbtverhuurmakelaars.nl/woningen"
];
const enlaces = new Set([...[...html.matchAll(/href=\\?"(https:\/\/[^"\\$]+)/g)].map(m => m[1]), ...portales]);
let rotos = 0;
for (const u of enlaces) {
  let r;
  try { r = (await fetch(u, { signal: AbortSignal.timeout(20000) })).status; }
  catch (e) { r = e.cause?.code || e.name; }
  const roto = [404, 410, "ENOTFOUND"].includes(r);
  if (roto) rotos++;
  console.log(roto ? "ROTO" : r === 200 ? "bien" : "sin confirmar", r, u);
}
process.exit(rotos ? 1 : 0);
