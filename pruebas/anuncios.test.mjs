// Pruebas de la lectura de anuncios y de que los límites legales de Ayuda estén al día. Ejecutar: node --test pruebas/
// Los anuncios son inventados, pero imitan el formato de Pararius, Funda y Kamernet.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const trozo = (desde, hasta) => {
  const a = html.indexOf(desde), b = html.indexOf(hasta, a);
  assert.ok(a > 0 && b > a, `No encuentro en index.html: ${a > 0 ? hasta : desde}`);
  return html.slice(a, b);
};
const api = vm.runInNewContext(`
  ${trozo("/* Convierte", "/* --- Formulario --- */")}
  ${trozo("const LIMITES", "const PERMISO")}
  ({ extraer, deducirDeUrl, tituloDesdeUrl, LIMITES })`, { URL });

const leer = (texto, esperado) => {
  const r = api.extraer(texto);
  for (const [k, v] of Object.entries(esperado)) assert.equal(r[k], v, `${k}: esperaba ${v} y leyó ${r[k]}`);
};

test("Pararius en inglés", () => leer(`For rent: Apartment Voorbeeldstraat
€1,650 per month (excl.)
62 m²
3 rooms
Furnished
Description
Bright apartment with 2 bedrooms. Deposit: €3,300. Service costs €75 per month.
Income requirement: 3x the monthly rent. Registration is possible.
Similar places
€950 per month 30 m²`, { precio: 1650, m2: 62, hab: 2, fianza: 3300, gastos: 75, emp: "si" }));

test("Funda en neerlandés", () => leer(`Te huur: Voorbeeldlaan 12
€ 1.200 per maand
Woonoppervlakte 55 m²
Aantal kamers 3 kamers (2 slaapkamers)
Huurprijs € 1.200 per maand. Servicekosten € 45 per maand. Waarborgsom € 2.400.
Inkomenseis € 3.600 bruto per maand. Inschrijving is niet mogelijk.`,
  { precio: 1200, m2: 55, hab: 2, fianza: 2400, gastos: 45, emp: "no" }));

test("Kamernet: habitación con decimales", () => leer(`Room in Voorbeeldstraat
9.96 m²
€850 per month, utilities included
Deposit €850
No registration possible`, { precio: 850, m2: 9, fianza: 850, emp: "no" }));

test("Pararius en español", () => leer(`Piso Voorbeeldstraat
1.450 € al mes
48 m²
2 habitaciones
Este piso tiene 1 dormitorio. Fianza: 2.900 €.`, { precio: 1450, m2: 48, hab: 1, fianza: 2900 }));

test("«3 kamers» sin más cuenta el salón", () => leer("Huur € 1.100 p/m, 3 kamers, 50 m2", { hab: 2, kamers: 3 }));
test("el garaje no es el alquiler", () => leer("Parkeerplaats € 250 per maand\nHuurprijs € 1.500 per maand", { precio: 1500 }));
test("una tasa de registro no dice nada del empadronamiento", () => leer("Rent €900 per month. Registration fee €30.", { precio: 900, emp: undefined }));

test("enlaces de los tres portales", () => {
  const casos = [
    ["https://www.pararius.com/apartamento-piso-en-alquiler/amsterdam/ab12cd34/voorbeeldstraat", "piso", "Voorbeeldstraat"],
    ["https://www.funda.nl/detail/huur/diemen/appartement-voorbeeldlaan-12/80000000/", "piso", "Voorbeeldlaan 12"],
    ["https://kamernet.nl/en/for-rent/room-amsterdam/voorbeeldstraat/room-2400000", "habitacion", "Voorbeeldstraat"]
  ];
  for (const [u, tipo, titulo] of casos) {
    assert.deepEqual({ ...api.deducirDeUrl(u) }, { tipo }, u);
    assert.equal(api.tituloDesdeUrl(u), titulo);
  }
});

test("hay límites legales para el año en curso", () => {
  const anio = new Date().getFullYear();
  assert.ok(api.LIMITES[anio], `Añade a LIMITES las cifras de ${anio}: volkshuisvestingnederland.nl, «Maximale huurprijsgrenzen». Revisa también PERMISO en amsterdam.nl.`);
});
