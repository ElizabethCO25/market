/**
 * Catálogo real de Market (diciembre 2026), cargado desde el listado y las fotos de Elizabeth.
 * Precios en céntimos. Presentación: ver src/domain/presentation.ts.
 *  - kilo: precio por kg, mínimo `min` gramos.
 *  - peso-o-unidad: precio por kg; la unidad se estima con `weight` gramos.
 *  - unidad / atado: precio por pieza o atado; `weight` es el peso aproximado.
 *  - paquete: envase de `weight` gramos con precio fijo.
 * `photo`: archivo original de la carpeta ProductosMarket (se convierte a public/products/<slug>.png, sin fondo; ver scripts/fotos).
 * Generar el SQL de carga: npx tsx scripts/catalog-sql.ts > /tmp/catalogo.sql
 */
import { getPresentation, type PresentationId } from "../../src/domain/presentation"

/** Categorías del catálogo. Idempotente: el SQL de carga hace upsert por `slug`. */
export const CATEGORIES = [
  { slug: "frutas", name: "Frutas", icon: "apple", sortOrder: 1 },
  { slug: "verduras", name: "Verduras", icon: "leaf", sortOrder: 2 },
  { slug: "germinados", name: "Germinados", icon: "sprout", sortOrder: 3 },
  { slug: "hierbas", name: "Hierbas", icon: "flower", sortOrder: 4 },
  { slug: "tuberculos", name: "Tubérculos", icon: "carrot", sortOrder: 5 },
  { slug: "abarrotes", name: "Abarrotes", icon: "shopping-basket", sortOrder: 6 },
  { slug: "limpieza", name: "Limpieza", icon: "spray-can", sortOrder: 7 },
] as const

export interface CatalogItem {
  slug: string
  name: string
  category: "frutas" | "verduras" | "germinados" | "hierbas" | "tuberculos" | "abarrotes" | "limpieza"
  presentation: PresentationId
  price: number
  /** Mínimo y paso en gramos (solo kilo / peso-o-unidad). */
  min?: 250 | 500 | 1000
  /** Gramos por unidad, atado o paquete. */
  weight?: number
  description: string
  photo: string | null
}

export const CATALOG: CatalogItem[] = [
  // Frutas
  { slug: "platano-de-seda", name: "Plátano de seda", category: "frutas", presentation: "peso-o-unidad", price: 359, min: 500, weight: 150, description: "Plátano dulce y suave, ideal para el desayuno y los batidos.", photo: "platano.jpg" },
  { slug: "palta-hass", name: "Palta Hass", category: "frutas", presentation: "peso-o-unidad", price: 999, min: 500, weight: 220, description: "Palta cremosa de cáscara rugosa, lista para madurar en casa.", photo: "Hass Avocados.jpg" },
  { slug: "palta-fuerte", name: "Palta Fuerte", category: "frutas", presentation: "peso-o-unidad", price: 999, min: 500, weight: 300, description: "Palta de cáscara lisa y pulpa suave, perfecta para ensaladas.", photo: "Fuerte Avocados.jpg" },
  { slug: "manzana-roja", name: "Manzana roja", category: "frutas", presentation: "peso-o-unidad", price: 899, min: 500, weight: 180, description: "Manzana crocante y jugosa para la lonchera o el postre.", photo: "Fruto-Manzana roja.jpg" },
  { slug: "naranja-para-jugo", name: "Naranja para jugo", category: "frutas", presentation: "kilo", price: 399, min: 1000, description: "Naranja jugosa seleccionada para jugos frescos.", photo: "naranja jugo.png" },
  { slug: "naranja-de-mesa", name: "Naranja de mesa", category: "frutas", presentation: "peso-o-unidad", price: 899, min: 500, weight: 220, description: "Naranja dulce y fácil de pelar, para comer en gajos.", photo: "naranja de mesa.jpg" },
  { slug: "mandarina-sin-pepa", name: "Mandarina sin pepa", category: "frutas", presentation: "peso-o-unidad", price: 530, min: 500, weight: 120, description: "Mandarina dulce, sin pepas y fácil de pelar.", photo: null },
  { slug: "limon", name: "Limón", category: "frutas", presentation: "kilo", price: 490, min: 500, description: "Limón ácido y jugoso para ceviches, limonadas y aderezos.", photo: "limon.jpg" },
  { slug: "pina-golden", name: "Piña golden", category: "frutas", presentation: "unidad", price: 999, weight: 1500, description: "Piña dulce y aromática, de pulpa dorada.", photo: "Pineapple.jpg" },
  { slug: "papaya", name: "Papaya", category: "frutas", presentation: "peso-o-unidad", price: 650, min: 1000, weight: 1500, description: "Papaya dulce y suave, rica en fibra.", photo: "papaya.jpg" },
  { slug: "mango-edward", name: "Mango Edward", category: "frutas", presentation: "peso-o-unidad", price: 899, min: 500, weight: 450, description: "Mango de pulpa jugosa y sin hilos, muy dulce.", photo: "How to Cut a Mango.jpg" },
  { slug: "sandia", name: "Sandía", category: "frutas", presentation: "peso-o-unidad", price: 319, min: 1000, weight: 4000, description: "Sandía refrescante y jugosa para el verano.", photo: "sandia.jpg" },
  { slug: "uva-verde-sin-pepa", name: "Uva verde sin pepa", category: "frutas", presentation: "kilo", price: 1699, min: 500, description: "Uva verde crocante y dulce, sin pepas.", photo: "uva verde.jpg" },
  { slug: "uva-borgona", name: "Uva borgoña", category: "frutas", presentation: "kilo", price: 748, min: 500, description: "Uva borgoña aromática, de sabor intenso.", photo: "uva corgoña.jpg" },
  { slug: "arandano-500-g", name: "Arándano (500 g)", category: "frutas", presentation: "paquete", price: 1400, weight: 500, description: "Arándanos frescos en envase de 500 g.", photo: "arandanos.jpg" },
  { slug: "fresa-600-g", name: "Fresa (600 g)", category: "frutas", presentation: "paquete", price: 1799, weight: 600, description: "Fresas seleccionadas en envase de 600 g.", photo: "fresas.jpg" },
  { slug: "pera", name: "Pera", category: "frutas", presentation: "peso-o-unidad", price: 749, min: 500, weight: 180, description: "Pera jugosa y dulce, de textura suave.", photo: "Green Pear_.jpg" },
  { slug: "maracuya", name: "Maracuyá", category: "frutas", presentation: "kilo", price: 899, min: 500, description: "Maracuyá aromático para jugos, postres y cocteles.", photo: "Maracuyá.jpg" },
  { slug: "granada", name: "Granada", category: "frutas", presentation: "peso-o-unidad", price: 799, min: 500, weight: 350, description: "Granada de granos rojos y jugosos.", photo: "granada.jpg" },
  { slug: "granadilla", name: "Granadilla", category: "frutas", presentation: "unidad", price: 159, weight: 100, description: "Granadilla dulce y perfumada, por unidad.", photo: "Granadilla, 1 Stk_.jpg" },
  // Tubérculos
  { slug: "papa-blanca-yungay", name: "Papa blanca yungay", category: "tuberculos", presentation: "kilo", price: 399, min: 1000, description: "Papa harinosa para sancochar, freír o hacer puré.", photo: "papa blanca.jpg" },
  { slug: "papa-canchan", name: "Papa canchán", category: "tuberculos", presentation: "kilo", price: 1099, min: 1000, description: "Papa de piel rosada, ideal para papas fritas.", photo: "papa canchan.jpg" },
  { slug: "papa-huayro", name: "Papa huayro", category: "tuberculos", presentation: "kilo", price: 940, min: 1000, description: "Papa harinosa de sabor intenso, ideal para guisos.", photo: "papa huayro.jpg" },
  { slug: "papa-amarilla", name: "Papa amarilla", category: "tuberculos", presentation: "kilo", price: 740, min: 1000, description: "Papa amarilla cremosa para causa y puré.", photo: "papa amarilla tumbay.jpg" },
  { slug: "papa-peruana", name: "Papa peruana", category: "tuberculos", presentation: "kilo", price: 899, min: 1000, description: "Papa peruana versátil para el día a día.", photo: "papa peruana.jpg" },
  { slug: "papa-nativa", name: "Papa nativa", category: "tuberculos", presentation: "kilo", price: 999, min: 500, description: "Mezcla de papas nativas de colores y sabores andinos.", photo: "papa nativa.jpg" },
  { slug: "camote-amarillo", name: "Camote amarillo", category: "tuberculos", presentation: "kilo", price: 340, min: 1000, description: "Camote dulce para acompañar el ceviche o hornear.", photo: "camote amarilloo.jpg" },
  { slug: "camote-morado", name: "Camote morado", category: "tuberculos", presentation: "kilo", price: 380, min: 1000, description: "Camote morado dulce, ideal sancochado o al horno.", photo: "Camote morado.jpg" },
  // Verduras
  { slug: "cebolla-roja", name: "Cebolla roja", category: "verduras", presentation: "kilo", price: 499, min: 500, description: "Cebolla roja para sarsas, ceviches y aderezos.", photo: "cebolla morada.jpg" },
  { slug: "cebolla-blanca", name: "Cebolla blanca", category: "verduras", presentation: "kilo", price: 599, min: 500, description: "Cebolla blanca de sabor suave.", photo: "cebolla blanca.jpg" },
  { slug: "ajo", name: "Ajo", category: "verduras", presentation: "kilo", price: 2079, min: 250, description: "Ajo aromático para el aderezo de cada día.", photo: "ajo.jpg" },
  { slug: "tomate-250-g", name: "Tomate (250 g)", category: "verduras", presentation: "paquete", price: 669, weight: 250, description: "Tomates seleccionados en presentación de 250 g.", photo: "tomate.jpg" },
  { slug: "esparrago", name: "Espárrago", category: "verduras", presentation: "kilo", price: 850, min: 500, description: "Espárrago verde tierno para saltear o hacer a la plancha.", photo: "esparrago.jpg" },
  { slug: "berros-120-g", name: "Berros (120 g)", category: "verduras", presentation: "paquete", price: 1050, weight: 120, description: "Berros frescos y picantes en bolsa de 120 g.", photo: null },
  { slug: "zanahoria", name: "Zanahoria", category: "verduras", presentation: "kilo", price: 999, min: 500, description: "Zanahoria dulce y crocante.", photo: "zanahoria.jpg" },
  { slug: "pepino", name: "Pepino", category: "verduras", presentation: "peso-o-unidad", price: 750, min: 500, weight: 300, description: "Pepino fresco para ensaladas y aguas saborizadas.", photo: "pepino.jpg" },
  { slug: "zapallo", name: "Zapallo", category: "verduras", presentation: "kilo", price: 629, min: 500, description: "Zapallo macre para locros, sopas y purés.", photo: "zapallo.jpg" },
  { slug: "zapallo-italiano", name: "Zapallo italiano", category: "verduras", presentation: "kilo", price: 289, min: 500, description: "Zapallito italiano tierno para saltear o rellenar.", photo: "zapallo italiano.jpg" },
  { slug: "vainita", name: "Vainita", category: "verduras", presentation: "kilo", price: 1379, min: 500, description: "Vainita verde y tierna.", photo: "vainita.jpg" },
  { slug: "arveja-verde", name: "Arveja verde", category: "verduras", presentation: "kilo", price: 1679, min: 500, description: "Arveja verde fresca en vaina.", photo: "arveja verde.jpg" },
  { slug: "haba", name: "Haba", category: "verduras", presentation: "kilo", price: 799, min: 500, description: "Haba fresca para guisos y sancochados.", photo: "Haba.jpg" },
  { slug: "choclo", name: "Choclo", category: "verduras", presentation: "unidad", price: 430, weight: 350, description: "Choclo de grano grande y tierno.", photo: "Choclo_.jpg" },
  { slug: "pimiento-rojo", name: "Pimiento rojo", category: "verduras", presentation: "peso-o-unidad", price: 1679, min: 500, weight: 200, description: "Pimiento rojo carnoso y dulce.", photo: "pimiento rojo.jpg" },
  { slug: "pimiento-verde", name: "Pimiento verde", category: "verduras", presentation: "peso-o-unidad", price: 990, min: 500, weight: 200, description: "Pimiento verde para saltados y guisos.", photo: "pimiento verde.jpg" },
  { slug: "aji-amarillo", name: "Ají amarillo", category: "verduras", presentation: "kilo", price: 2049, min: 250, description: "Ají amarillo fresco, base de la cocina peruana.", photo: "aji amarillo.jpg" },
  { slug: "beterraga", name: "Beterraga", category: "verduras", presentation: "atado", price: 689, weight: 800, description: "Atado de beterragas frescas.", photo: "beterraga.jpg" },
  { slug: "brocoli", name: "Brócoli", category: "verduras", presentation: "kilo", price: 1149, min: 500, description: "Brócoli verde intenso, firme y fresco.", photo: "brocoli.jpg" },
  { slug: "coliflor", name: "Coliflor", category: "verduras", presentation: "unidad", price: 899, weight: 800, description: "Coliflor blanca y compacta, por unidad.", photo: "Coliflor.jpg" },
  { slug: "col", name: "Col", category: "verduras", presentation: "unidad", price: 429, weight: 1500, description: "Col verde crocante, por unidad.", photo: "Col verde.jpg" },
  { slug: "col-morada", name: "Col morada", category: "verduras", presentation: "unidad", price: 639, weight: 1200, description: "Col morada para ensaladas coloridas, por unidad.", photo: "Col Morado.jpg" },
  { slug: "lechuga-americana", name: "Lechuga americana", category: "verduras", presentation: "unidad", price: 670, weight: 500, description: "Lechuga americana crocante, por unidad.", photo: "Lettuce (lechuga).jpg" },
  { slug: "espinaca", name: "Espinaca", category: "verduras", presentation: "kilo", price: 999, min: 500, description: "Espinaca fresca de hojas verdes.", photo: "espinaca.jpg" },
  { slug: "espinaca-bebe-150-g", name: "Espinaca bebé (150 g)", category: "verduras", presentation: "paquete", price: 740, weight: 150, description: "Hojas tiernas de espinaca bebé, listas para ensalada.", photo: "espinaca bebe.jpg" },
  { slug: "acelga", name: "Acelga", category: "verduras", presentation: "atado", price: 259, weight: 400, description: "Atado de acelga fresca.", photo: "Acelgas.jpg" },
  { slug: "alcachofa", name: "Alcachofa", category: "verduras", presentation: "unidad", price: 549, weight: 250, description: "Alcachofa fresca, por unidad.", photo: "alcachofa.jpg" },
  { slug: "apio", name: "Apio", category: "verduras", presentation: "atado", price: 670, weight: 500, description: "Atado de apio fresco para jugos y sopas.", photo: "apio.jpg" },
  { slug: "berenjena", name: "Berenjena", category: "verduras", presentation: "unidad", price: 399, weight: 300, description: "Berenjena firme y brillante, por unidad.", photo: "berenjena.jpg" },
  // Germinados
  { slug: "germinado-de-arugula-100-g", name: "Germinado de arúgula (100 g)", category: "germinados", presentation: "paquete", price: 1550, weight: 100, description: "Germinado de arúgula de sabor picante, envase de 100 g.", photo: "arugula.jpg" },
  { slug: "germinado-de-alfalfa-100-g", name: "Germinado de alfalfa (100 g)", category: "germinados", presentation: "paquete", price: 1550, weight: 100, description: "Germinado de alfalfa suave y crocante, envase de 100 g.", photo: "alfa alfa.jpg" },
  { slug: "mix-de-germinados-100-g", name: "Mix de germinados (100 g)", category: "germinados", presentation: "paquete", price: 1550, weight: 100, description: "Mezcla de germinados frescos, envase de 100 g.", photo: "mix germiandos.jpeg" },
  // Hierbas
  { slug: "culantro", name: "Culantro", category: "hierbas", presentation: "atado", price: 239, weight: 100, description: "Atado de culantro fresco y aromático.", photo: "🌿 Cilantro.jpg" },
  { slug: "perejil", name: "Perejil", category: "hierbas", presentation: "atado", price: 129, weight: 100, description: "Atado de perejil fresco.", photo: "Perejil.jpg" },
  { slug: "hierbabuena", name: "Hierbabuena", category: "hierbas", presentation: "atado", price: 99, weight: 80, description: "Atado de hierbabuena para infusiones y sopas.", photo: "hierbabuena.jpg" },
  { slug: "cebolla-china", name: "Cebolla china", category: "hierbas", presentation: "atado", price: 599, weight: 200, description: "Atado de cebolla china para chaufa y sopas.", photo: "cebolla china.jpg" },
  // Abarrotes y Limpieza (diciembre 2026): catálogo curado a partir del proveedor Makro/Plaza Vea,
  // con precio final e incremento aprobados por Elizabeth. `photo: "proveedor"` indica que la imagen
  // ya está editada en public/products/<slug>.png (no pasa por scripts/fotos).
  // Abarrotes
  { slug: "aceite-girasol-vallenorte-900ml", name: "Aceite Girasol Vallenorte Botella 900g", category: "abarrotes", presentation: "paquete", price: 1150, weight: 900, description: "Aceite de girasol ligero, ideal para frituras y preparaciones diarias.", photo: "proveedor" },
  { slug: "mezcla-aceites-oli21-500ml", name: "Mezcla de Aceites Girasol y Oliva Extra Virgen Oli21 Botella 500ml", category: "abarrotes", presentation: "paquete", price: 1990, weight: 500, description: "Mezcla de aceite de girasol y oliva extra virgen, sabor suave y versátil.", photo: "proveedor" },
  { slug: "aceite-oliva-el-olivar-500ml", name: "Aceite de Oliva El Olivar Extra Virgen Botella 500ml", category: "abarrotes", presentation: "paquete", price: 3790, weight: 500, description: "Aceite de oliva extra virgen de primera presión en frío, botella de 500 ml.", photo: "proveedor" },
  { slug: "aceite-oliva-el-olivar-1l", name: "Aceite de Oliva El Olivar Extra Virgen Botella 1L", category: "abarrotes", presentation: "paquete", price: 6290, weight: 1000, description: "Aceite de oliva extra virgen de primera presión en frío, botella de 1 litro.", photo: "proveedor" },
  { slug: "aceite-vegetal-primor-900ml", name: "Aceite Vegetal Primor Clásico Botella 900ml", category: "abarrotes", presentation: "paquete", price: 1080, weight: 900, description: "Aceite vegetal clásico para el día a día en la cocina.", photo: "proveedor" },
  { slug: "arroz-extra-faraon-750g", name: "Arroz Extra Faraón Bolsa 750g", category: "abarrotes", presentation: "paquete", price: 490, weight: 750, description: "Arroz extra de grano entero, para el arroz de todos los días.", photo: "proveedor" },
  { slug: "arroz-extra-costeno-750g", name: "Arroz Extra Costeño Bolsa 750g", category: "abarrotes", presentation: "paquete", price: 550, weight: 750, description: "Arroz extra Costeño, grano suelto y de cocción pareja.", photo: "proveedor" },
  { slug: "arroz-arborio-costeno-750g", name: "Arroz Arborio Costeño Bolsa 750g", category: "abarrotes", presentation: "paquete", price: 1080, weight: 750, description: "Arroz arbóreo cremoso, ideal para risottos y preparaciones especiales.", photo: "proveedor" },
  { slug: "arroz-integral-costeno-750g", name: "Arroz Integral Costeño Bolsa 750g", category: "abarrotes", presentation: "paquete", price: 780, weight: 750, description: "Arroz integral, más fibra para una alimentación balanceada.", photo: "proveedor" },
  { slug: "arroz-superior-paisana-1kg", name: "Arroz Superior Paisana Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 630, weight: 1000, description: "Arroz superior de grano seleccionado, bolsa de 1 kg.", photo: "proveedor" },
  { slug: "arroz-superior-faraon-1kg", name: "Arroz Superior Faraón Añejo Amarillo Bolsa 1kg", category: "abarrotes", presentation: "paquete", price: 690, weight: 1000, description: "Arroz superior añejo, grano amarillo de cocción uniforme.", photo: "proveedor" },
  { slug: "azucar-blanca-dulfina-1kg", name: "Azúcar Blanca Dulfina Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 630, weight: 1000, description: "Azúcar blanca refinada para endulzar bebidas y postres.", photo: "proveedor" },
  { slug: "panela-organica-onza-1kg", name: "Panela Orgánica Onza Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 1799, weight: 1000, description: "Panela orgánica sin refinar, alternativa natural al azúcar.", photo: "proveedor" },
  { slug: "azucar-rubia-dulfina-1kg", name: "Azúcar Rubia Dulfina Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 580, weight: 1000, description: "Azúcar rubia de sabor suave, ideal para repostería casera.", photo: "proveedor" },
  { slug: "azucar-rubia-cartavio-1kg", name: "Azúcar Rubia Cartavio Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 650, weight: 1000, description: "Azúcar rubia Cartavio, bolsa de 1 kg para uso diario.", photo: "proveedor" },
  { slug: "chocolate-sapito-20x10g", name: "Chocolate Sapito Clasico 20 x10g", category: "abarrotes", presentation: "paquete", price: 960, weight: 200, description: "Barritas de chocolate clásico, presentación individual de 20 unidades.", photo: "proveedor" },
  { slug: "crema-aji-tari-alacena-400g", name: "Crema de Ají Tarí Alacena Doypack 400g", category: "abarrotes", presentation: "paquete", price: 1450, weight: 400, description: "Crema de ají amarillo lista para sazonar y acompañar comidas.", photo: "proveedor" },
  { slug: "crema-aji-queso-huancaina-alacena-400g", name: "Crema de Ají y Queso Alacena Huancaína Doypack 400g", category: "abarrotes", presentation: "paquete", price: 1450, weight: 400, description: "Crema huancaína lista para servir sobre papas o pastas.", photo: "proveedor" },
  { slug: "caldo-gallina-dona-gusta-42g", name: "Caldo de Gallina Doña Gusta Concentrado en Polvo Caja 42g", category: "abarrotes", presentation: "paquete", price: 290, weight: 42, description: "Caldo concentrado en polvo sabor a gallina, para sopas y guisos.", photo: "proveedor" },
  { slug: "caldo-carne-dona-gusta-42g", name: "Caldo de Carne Doña Gusta Concentrado en Polvo Caja 42g", category: "abarrotes", presentation: "paquete", price: 290, weight: 42, description: "Caldo concentrado en polvo sabor a carne, para sopas y guisos.", photo: "proveedor" },
  { slug: "ketchup-alacena-800g", name: "Ketchup Alacena Doypack 800g", category: "abarrotes", presentation: "paquete", price: 1350, weight: 800, description: "Salsa de tomate ketchup, envase familiar de 800 g.", photo: "proveedor" },
  { slug: "ketchup-alacena-380g", name: "Ketchup Alacena Doypack 380g", category: "abarrotes", presentation: "paquete", price: 1050, weight: 380, description: "Salsa de tomate ketchup en envase de 380 g.", photo: "proveedor" },
  { slug: "mayonesa-alacena-235g", name: "Mayonesa Alacena Doypack 235g", category: "abarrotes", presentation: "paquete", price: 950, weight: 235, description: "Mayonesa clásica en doypack de 235 g.", photo: "proveedor" },
  { slug: "mayonesa-alacena-850g", name: "Mayonesa Alacena Doypack 850g", category: "abarrotes", presentation: "paquete", price: 1900, weight: 850, description: "Mayonesa clásica, envase familiar de 850 g.", photo: "proveedor" },
  { slug: "mostaza-alacena-400g", name: "Mostaza AlaCena Doypack 400g", category: "abarrotes", presentation: "paquete", price: 1050, weight: 400, description: "Mostaza clásica para sándwiches y aderezos.", photo: "proveedor" },
  { slug: "mostaza-libbys-200g", name: "Mostaza Libby's Doypack 200g", category: "abarrotes", presentation: "paquete", price: 630, weight: 200, description: "Mostaza Libby's en envase de 200 g.", photo: "proveedor" },
  { slug: "sal-marina-emsal-mesa-1kg", name: "Sal Marina Emsal Mesa Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 290, weight: 1000, description: "Sal marina fina para la mesa, bolsa de 1 kg.", photo: "proveedor" },
  { slug: "sal-marina-emsal-cocina-1kg", name: "Sal Marina Emsal Cocina Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 290, weight: 1000, description: "Sal marina para cocinar, bolsa de 1 kg.", photo: "proveedor" },
  { slug: "sillao-kikko-500ml", name: "Salsa de Soya Kikko Siyau Sazonador Oriental Botella 500ml", category: "abarrotes", presentation: "paquete", price: 650, weight: 500, description: "Sillao (salsa de soya) para sazonar platos orientales y criollos.", photo: "proveedor" },
  { slug: "sillao-ajinomoto-1l", name: "Salsa de Soya Sillao Ajinomoto Ajinosillao 1L", category: "abarrotes", presentation: "paquete", price: 890, weight: 1000, description: "Sillao Ajinomoto en botella de 1 litro.", photo: "proveedor" },
  { slug: "vinagre-blanco-florida-1l", name: "Vinagre Blanco Florida Botella 1L", category: "abarrotes", presentation: "paquete", price: 610, weight: 1000, description: "Vinagre blanco para aderezos, encurtidos y limpieza de alimentos.", photo: "proveedor" },
  { slug: "vinagre-blanco-derby-1l", name: "Vinagre Derby Blanco Botella 1L", category: "abarrotes", presentation: "paquete", price: 490, weight: 1000, description: "Vinagre blanco Derby, botella de 1 litro.", photo: "proveedor" },
  { slug: "atun-trozos-florida-6x140g", name: "Trozos de Atún en Aceite Vegetal Florida Lata 140g Paquete 6un", category: "abarrotes", presentation: "paquete", price: 3350, weight: 840, description: "Trozos de atún en aceite vegetal, pack de 6 latas de 140 g.", photo: "proveedor" },
  { slug: "atun-trocitos-florida-6x140g", name: "Trocitos de Atún con Aceite Vegetal Florida Lata 140g Paquete 6un", category: "abarrotes", presentation: "paquete", price: 2950, weight: 840, description: "Trocitos de atún en aceite vegetal, pack de 6 latas de 140 g.", photo: "proveedor" },
  { slug: "choclo-dulce-valle-fertil-432g", name: "Choclo Dulce Desgranado Valle Fertil Lata 432g", category: "abarrotes", presentation: "paquete", price: 1080, weight: 432, description: "Choclo dulce desgranado en conserva, listo para ensaladas y guisos.", photo: "proveedor" },
  { slug: "palmito-valle-fertil-450g", name: "Conserva Valle Fertil Corazones de Palmito Gourmet Frasco 450g", category: "abarrotes", presentation: "paquete", price: 2390, weight: 450, description: "Corazones de palmito en conserva, frasco de 450 g.", photo: "proveedor" },
  { slug: "fideo-chino-san-sen-500g", name: "Fideo Chino San Sen Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 720, weight: 500, description: "Fideo chino para saltados y sopas orientales.", photo: "proveedor" },
  { slug: "fideo-chino-san-sen-1kg", name: "Fideo chino San Sen Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 1090, weight: 1000, description: "Fideo chino en bolsa familiar de 1 kg.", photo: "proveedor" },
  { slug: "fideos-tornillo-don-vittorio-250g", name: "Fideos Tornillo Don Vittorio Bolsa 250g", category: "abarrotes", presentation: "paquete", price: 290, weight: 250, description: "Fideo tornillo para ensaladas frías y guisos.", photo: "proveedor" },
  { slug: "fideos-canuto-don-vittorio-250g", name: "Fideos Canuto Rayado Don Vittorio Bolsa 250g", category: "abarrotes", presentation: "paquete", price: 290, weight: 250, description: "Fideo canuto rayado, ideal para salsas espesas.", photo: "proveedor" },
  { slug: "fideos-spaghetti-don-vittorio-950g", name: "Fideos Don Vittorio Spaghetti Bolsa 950g", category: "abarrotes", presentation: "paquete", price: 710, weight: 950, description: "Spaghetti clásico, bolsa familiar de 950 g.", photo: "proveedor" },
  { slug: "fideos-spaghetti-don-vittorio-500g", name: "Fideos Don Vittorio Spaghetti Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 420, weight: 500, description: "Spaghetti clásico en bolsa de 500 g.", photo: "proveedor" },
  { slug: "salsa-tomate-pomarola-290g", name: "Salsa de Tomate Pomarola Doypack 290g", category: "abarrotes", presentation: "paquete", price: 400, weight: 290, description: "Salsa de tomate lista para pastas, doypack de 290 g.", photo: "proveedor" },
  { slug: "salsa-tomate-pomarola-145g", name: "Salsa Clásica de Tomate Pomarola Doypack 145g", category: "abarrotes", presentation: "paquete", price: 220, weight: 145, description: "Salsa de tomate clásica en envase de 145 g.", photo: "proveedor" },
  { slug: "galletas-oreo-chocolate-131g", name: "Galletas Oreo Cobertura de Chocolate Caja 131.2g", category: "abarrotes", presentation: "paquete", price: 830, weight: 131, description: "Galletas con cobertura de chocolate, caja de 131 g.", photo: "proveedor" },
  { slug: "galletas-soda-san-jorge-7un", name: "Galletas de Soda San Jorge Paquete 7un", category: "abarrotes", presentation: "paquete", price: 580, weight: 200, description: "Galletas de soda clásicas, paquete de 7 unidades.", photo: "proveedor" },
  { slug: "galletas-soda-field-6un", name: "Galletas Saladas Field Soda Paquete 6un", category: "abarrotes", presentation: "paquete", price: 550, weight: 180, description: "Galletas saladas tipo soda, paquete de 6 unidades.", photo: "proveedor" },
  { slug: "macaroni-cheese-kraft-original-206g", name: "Comidas Instantánea Kraft Macaroni & Cheese original Caja 206g", category: "abarrotes", presentation: "paquete", price: 830, weight: 206, description: "Macarrones con salsa de queso lista en minutos, sabor original.", photo: "proveedor" },
  { slug: "macaroni-cheese-kraft-tres-quesos-206g", name: "Macaroni & Cheese Kraft Tres Quesos Caja 206g", category: "abarrotes", presentation: "paquete", price: 830, weight: 206, description: "Macarrones con salsa tres quesos, listos en minutos.", photo: "proveedor" },
  { slug: "pure-papa-knorr-125g", name: "Puré de Papa Knorr Bolsa 125g", category: "abarrotes", presentation: "paquete", price: 690, weight: 125, description: "Puré de papa instantáneo, listo en minutos.", photo: "proveedor" },
  { slug: "sopa-ajinomen-gallina-80g", name: "Sopa Instántanea Ajinomen Sabor a Gallina Bolsa 80g", category: "abarrotes", presentation: "paquete", price: 250, weight: 80, description: "Sopa instantánea sabor a gallina, lista en minutos.", photo: "proveedor" },
  { slug: "sopa-ajinomen-pollo-80g", name: "Sopa Instántanea Ajinomen Sabor a Pollo Bolsa 80g", category: "abarrotes", presentation: "paquete", price: 250, weight: 80, description: "Sopa instantánea sabor a pollo, lista en minutos.", photo: "proveedor" },
  { slug: "arveja-granos-andinos-500g", name: "Arveja Granos Andinos Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 450, weight: 500, description: "Arveja seca partida para guisos y sopas.", photo: "proveedor" },
  { slug: "arveja-verde-costeno-500g", name: "Arveja Verde Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 450, weight: 500, description: "Arveja verde partida, bolsa de 500 g.", photo: "proveedor" },
  { slug: "frijol-canario-costeno-500g", name: "Frijol Canario Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 890, weight: 500, description: "Frijol canario para guisos tradicionales.", photo: "proveedor" },
  { slug: "frijol-panamito-costeno-500g", name: "Frijol Panamito Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 750, weight: 500, description: "Frijol panamito de grano suave.", photo: "proveedor" },
  { slug: "garbanzo-granos-andinos-500g", name: "Garbanzo Granos Andinos Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 690, weight: 500, description: "Garbanzo seco para guisos, ensaladas y purés.", photo: "proveedor" },
  { slug: "garbanzo-costeno-500g", name: "Garbanzo Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 790, weight: 500, description: "Garbanzo seco Costeño, bolsa de 500 g.", photo: "proveedor" },
  { slug: "lenteja-bebe-granos-andinos-500g", name: "Lenteja Bebé Granos Andinos Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 630, weight: 500, description: "Lenteja bebé de cocción rápida.", photo: "proveedor" },
  { slug: "lenteja-costeno-500g", name: "Lenteja Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 740, weight: 500, description: "Lenteja seca Costeño, bolsa de 500 g.", photo: "proveedor" },
  { slug: "pallar-granos-andinos-500g", name: "Pallar Granos Andinos Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 760, weight: 500, description: "Pallar seco para guisos y menestras tradicionales.", photo: "proveedor" },
  { slug: "pallar-costeno-500g", name: "Pallar Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 900, weight: 500, description: "Pallar seco Costeño, bolsa de 500 g.", photo: "proveedor" },
  { slug: "quinua-costeno-500g", name: "Quinua Costeño Bolsa 500g", category: "abarrotes", presentation: "paquete", price: 1050, weight: 500, description: "Quinua blanca, grano andino rico en proteína.", photo: "proveedor" },
  { slug: "quinua-blanca-aro-1kg", name: "Quinua Blanca Aro Bolsa 1Kg", category: "abarrotes", presentation: "paquete", price: 1479, weight: 1000, description: "Quinua blanca en bolsa familiar de 1 kg.", photo: "proveedor" },
  { slug: "chifle-salado-inka-chips-135g", name: "Chifle Salados Inka Chips Bolsa 135g", category: "abarrotes", presentation: "paquete", price: 890, weight: 135, description: "Chifle de plátano salado, piqueo crocante.", photo: "proveedor" },
  { slug: "chifle-leche-tigre-inka-chips-130g", name: "Chifle Leche de Tigre Inka Chips Bolsa 130g", category: "abarrotes", presentation: "paquete", price: 890, weight: 130, description: "Chifle sazonado sabor a leche de tigre.", photo: "proveedor" },
  { slug: "frutos-secos-villa-natura-150g", name: "Frutos Secos Villa Natura Cocktail Premium Bolsa 150g", category: "abarrotes", presentation: "paquete", price: 1000, weight: 150, description: "Mezcla premium de frutos secos para picar entre comidas.", photo: "proveedor" },
  { slug: "mixtura-villa-natura-150g", name: "Mixtura Natural Villa Natura Bolsa 150g", category: "abarrotes", presentation: "paquete", price: 800, weight: 150, description: "Mixtura natural de frutos secos y pasas.", photo: "proveedor" },
  { slug: "mani-salado-karinto-12x35g", name: "Maní Salado Karinto Tira 12 Bolsas 35g c/u", category: "abarrotes", presentation: "paquete", price: 1760, weight: 420, description: "Maní salado, tira de 12 bolsitas individuales.", photo: "proveedor" },
  { slug: "mani-karinto-crocante-100g", name: "Maní Karinto Crocante Picante Bolsa 100g", category: "abarrotes", presentation: "paquete", price: 600, weight: 100, description: "Maní crocante picante, bolsa de 100 g.", photo: "proveedor" },
  { slug: "nachos-tostitos-200g", name: "Nachos Tostitos Original Sal Bolsa 200g", category: "abarrotes", presentation: "paquete", price: 1170, weight: 200, description: "Nachos de maíz sabor original, para picar o compartir.", photo: "proveedor" },
  { slug: "piqueo-los-cuates-12x43g", name: "Piqueo Los Cuates Tradicional Tira 12 Bolsas 43g c/u", category: "abarrotes", presentation: "paquete", price: 1268, weight: 516, description: "Piqueo tradicional, tira de 12 bolsitas individuales.", photo: "proveedor" },
  { slug: "papas-pringles-104g", name: "Papas Pringles Original Lata 104g", category: "abarrotes", presentation: "paquete", price: 1050, weight: 104, description: "Papas en lata, sabor original, formato individual.", photo: "proveedor" },
  { slug: "papas-inka-chips-135g", name: "Papas Inka Chips con Sal de Mar Bolsa 135g", category: "abarrotes", presentation: "paquete", price: 850, weight: 135, description: "Papas fritas con sal de mar, piqueo crocante.", photo: "proveedor" },
  { slug: "papas-lays-mas-snax-330g", name: "Papas Lay's Clásicas + Piqueo Snax Original Bolsa 330g", category: "abarrotes", presentation: "paquete", price: 1290, weight: 330, description: "Combo de papas clásicas y piqueo, bolsa para compartir.", photo: "proveedor" },
  { slug: "chizitos-12x18g", name: "Chizitos Sabor a Queso Tira 12 Bolsas 18g c/u", category: "abarrotes", presentation: "paquete", price: 608, weight: 216, description: "Piqueo sabor a queso, tira de 12 bolsitas individuales.", photo: "proveedor" },
  // Limpieza
  { slug: "batea-polinplast-15", name: "Batea Polinplast Canoa #15", category: "limpieza", presentation: "unidad", price: 1090, weight: 300, description: "Batea plástica resistente, tamaño #15, para lavar y remojar ropa.", photo: "proveedor" },
  { slug: "batea-polinplast-20", name: "Batea Polinplast Canoa #20", category: "limpieza", presentation: "unidad", price: 1190, weight: 400, description: "Batea plástica resistente, tamaño #20, para lavar y remojar ropa.", photo: "proveedor" },
  { slug: "bolsas-basura-50l-x15", name: "Bolsa para Basura 50L x15un Super Bag con Cinta Negra", category: "limpieza", presentation: "paquete", price: 1190, weight: 15, description: "Bolsas para basura de 50 litros, paquete de 15 unidades.", photo: "proveedor" },
  { slug: "bolsas-basura-75l-x15", name: "Bolsa para Basura 75L x15un Super Bag con Cinta Negra", category: "limpieza", presentation: "paquete", price: 1350, weight: 15, description: "Bolsas para basura de 75 litros, paquete de 15 unidades.", photo: "proveedor" },
  { slug: "escoba-virutex-clasica", name: "Escoba Virutex La Grandaza Clásica", category: "limpieza", presentation: "unidad", price: 1790, weight: 400, description: "Escoba clásica de cerdas resistentes para el barrido diario.", photo: "proveedor" },
  { slug: "set-escoba-recogedor-virutex", name: "Set Escoba Poderosa con Recogedor Virutex", category: "limpieza", presentation: "unidad", price: 2190, weight: 800, description: "Set de escoba y recogedor a juego, para una limpieza rápida.", photo: "proveedor" },
  { slug: "guante-multiuso-virutex-m", name: "Guante Multiuso Corrugado Virutex Talla M", category: "limpieza", presentation: "unidad", price: 1350, weight: 60, description: "Guante multiuso corrugado, talla M, para lavar y limpiar.", photo: "proveedor" },
  { slug: "guantes-multiuso-virutex-m", name: "Guantes Multiuso Conveniente Virutex Talla M", category: "limpieza", presentation: "unidad", price: 1090, weight: 60, description: "Par de guantes multiuso, talla M, antideslizantes.", photo: "proveedor" },
  { slug: "limpiador-bano-antihongos-cif-450ml", name: "Limpiador Baño Antihongos Cif Doypack 450 ml", category: "limpieza", presentation: "paquete", price: 1020, weight: 450, description: "Limpiador antihongos para baño, elimina manchas y moho.", photo: "proveedor" },
  { slug: "limpiador-bano-cif-bioactive-450ml", name: "Limpiador Baño Cif Bioactive Doypack 450 ml", category: "limpieza", presentation: "paquete", price: 1000, weight: 450, description: "Limpiador de baño bioactive, remueve sarro y suciedad.", photo: "proveedor" },
  { slug: "esponja-scotch-brite-metalico", name: "Esponja Scotch-Brite Espiral Metálico 1 und", category: "limpieza", presentation: "unidad", price: 700, weight: 20, description: "Esponja metálica en espiral para ollas y sartenes.", photo: "proveedor" },
  { slug: "lavavajillas-sapolio-limon-800g", name: "Lavavajillas Sapolio Limón Pote 800g", category: "limpieza", presentation: "paquete", price: 750, weight: 800, description: "Lavavajillas en pasta aroma a limón, pote de 800 g.", photo: "proveedor" },
  { slug: "lavavajillas-sapolio-manzana-800g", name: "Lavavajillas Sapolio Manzana Pote 800g", category: "limpieza", presentation: "paquete", price: 750, weight: 800, description: "Lavavajillas en pasta aroma a manzana, pote de 800 g.", photo: "proveedor" },
  { slug: "sacagrasa-sapolio-limon-500ml", name: "Sacagrasa Sapolio Limón Repuesto Doypack 500ml", category: "limpieza", presentation: "paquete", price: 780, weight: 500, description: "Desengrasante para cocina, aroma a limón.", photo: "proveedor" },
  { slug: "antigrasa-cif-bioactive-450ml", name: "Limpiador Antigrasa Cif Bioactive Doypack 450 ml", category: "limpieza", presentation: "paquete", price: 950, weight: 450, description: "Limpiador antigrasa para cocina, acción rápida.", photo: "proveedor" },
  { slug: "ambientador-sapolio-potpurri-396ml", name: "Ambientador en Spray Sapolio Potpurri de Flores Frasco 396ml", category: "limpieza", presentation: "paquete", price: 990, weight: 396, description: "Ambientador en spray, aroma a potpurrí de flores.", photo: "proveedor" },
  { slug: "ambientador-sapolio-lavanda-396ml", name: "Ambientador en Spray Sapolio Lavanda Frasco 396ml", category: "limpieza", presentation: "paquete", price: 990, weight: 396, description: "Ambientador en spray, aroma a lavanda.", photo: "proveedor" },
  { slug: "cera-pasta-roja-sapolio-300ml", name: "Cera en Pasta Roja Sapolio Paquete 300ml", category: "limpieza", presentation: "paquete", price: 850, weight: 300, description: "Cera en pasta para pisos, da brillo y protección.", photo: "proveedor" },
  { slug: "cera-pasta-amarilla-tekno-300ml", name: "Cera en Pasta Tekno Amarilla Doypack 300ml", category: "limpieza", presentation: "paquete", price: 1050, weight: 300, description: "Cera en pasta amarilla, abrillantadora de pisos.", photo: "proveedor" },
  { slug: "limpia-inodoro-sapolio-450ml", name: "Limpia Inodoro Sapolio WC Desinfectante Limón Doypack 450ml", category: "limpieza", presentation: "paquete", price: 770, weight: 450, description: "Limpiador desinfectante para inodoro, remueve el sarro.", photo: "proveedor" },
  { slug: "desinfectante-bano-pato-marina-500ml", name: "Desinfectante Líquido para Baño Pato Limpieza Avanzada Marina Frasco 500ml", category: "limpieza", presentation: "paquete", price: 1800, weight: 500, description: "Desinfectante líquido para baño, aroma marino.", photo: "proveedor" },
  { slug: "insecticida-raid-aerosol-400ml", name: "Insecticida en Aerosol Raid Mata Zancudos y Moscas Frasco 400ml", category: "limpieza", presentation: "paquete", price: 1570, weight: 400, description: "Insecticida en aerosol contra zancudos y moscas.", photo: "proveedor" },
  { slug: "insecticida-raid-aparato-4-pastillas", name: "Insecticida Raid Aparato Eléctrico + 4 pastillas", category: "limpieza", presentation: "unidad", price: 2180, weight: 150, description: "Aparato eléctrico repelente con 4 pastillas de repuesto.", photo: "proveedor" },
  { slug: "lejia-sapolio-770ml", name: "Lejía Sapolio Original Botella 770g", category: "limpieza", presentation: "paquete", price: 270, weight: 770, description: "Lejía clásica para desinfectar y blanquear.", photo: "proveedor" },
  { slug: "limpiador-crema-cif-bioactive-750g", name: "Limpiador en Crema CIF Bioactive Original Botella 750g", category: "limpieza", presentation: "paquete", price: 1510, weight: 750, description: "Limpiador en crema multiusos, remueve suciedad difícil.", photo: "proveedor" },
  { slug: "limpiador-poett-900ml", name: "Limpiador Poett Alegra Tu Día Botella 900ml", category: "limpieza", presentation: "paquete", price: 620, weight: 900, description: "Limpiador multiusos perfumado para pisos y superficies.", photo: "proveedor" },
  { slug: "limpiavidrios-sapolio-500ml", name: "Limpiavidrios Sapolio Lavanda Repuesto Doypack 500ml", category: "limpieza", presentation: "paquete", price: 790, weight: 500, description: "Limpiavidrios aroma a lavanda, deja un brillo sin manchas.", photo: "proveedor" },
  { slug: "limpiavidrios-cif-bioactive-450ml", name: "Limpiavidrios Cif Bioactive Doypack 450 ml", category: "limpieza", presentation: "paquete", price: 890, weight: 450, description: "Limpiavidrios bioactive, acabado sin rayas.", photo: "proveedor" },
  { slug: "papel-higienico-noble-20-rollos", name: "Papel Higiénico Noble Plancha 10 paquetes x 2un c/u", category: "limpieza", presentation: "paquete", price: 1550, weight: 20, description: "Papel higiénico doble hoja, plancha de 20 rollos.", photo: "proveedor" },
  { slug: "servilletas-elite-100un", name: "Servilletas Elite Plus Eco Paquete 100un", category: "limpieza", presentation: "paquete", price: 570, weight: 100, description: "Servilletas de papel, paquete de 100 unidades.", photo: "proveedor" },
  { slug: "detergente-liquido-sapolio-ternura-2l", name: "Detergente Líquido Sapolio Matic Ternura Botella 2L", category: "limpieza", presentation: "paquete", price: 1890, weight: 2000, description: "Detergente líquido para ropa, aroma a ternura.", photo: "proveedor" },
  { slug: "detergente-liquido-sapolio-flores-2l", name: "Detergente líquido Sapolio Matic Flores Botella 2L", category: "limpieza", presentation: "paquete", price: 1890, weight: 2000, description: "Detergente líquido para ropa, aroma floral.", photo: "proveedor" },
  { slug: "detergente-polvo-marsella-2kg", name: "Detergente en Polvo Marsella Lavanda y Rosas Bolsa 2Kg", category: "limpieza", presentation: "paquete", price: 2000, weight: 2000, description: "Detergente en polvo aroma a lavanda y rosas.", photo: "proveedor" },
  { slug: "detergente-polvo-sapolio-bebe-2kg", name: "Detergente en Polvo Sapolio Bebé Bolsa 2Kg", category: "limpieza", presentation: "paquete", price: 1840, weight: 2000, description: "Detergente en polvo suave, especial para ropa de bebé.", photo: "proveedor" },
  { slug: "jabon-lavar-bolivar-380g", name: "Jabón de Lavar Bolívar Cuidado Total Bolsa 380g", category: "limpieza", presentation: "paquete", price: 730, weight: 380, description: "Jabón en barra para lavar ropa a mano.", photo: "proveedor" },
  { slug: "jabon-lavar-bolivar-limon-380g", name: "Jabón de Lavar Bolívar Cuidado Total Limón Bolsa 380g", category: "limpieza", presentation: "paquete", price: 730, weight: 380, description: "Jabón en barra aroma a limón, para lavar ropa a mano.", photo: "proveedor" },
  { slug: "quitamanchas-sapolio-1800ml", name: "Quitamanchas Sapolio Ropa Color Botella 1800ml", category: "limpieza", presentation: "paquete", price: 1770, weight: 1800, description: "Quitamanchas líquido para ropa de color.", photo: "proveedor" },
  { slug: "quitamanchas-vanish-1-8l", name: "Quitamanchas Líquido Vanish Ropa Color Doypack 1.8L", category: "limpieza", presentation: "paquete", price: 2800, weight: 1800, description: "Quitamanchas líquido Vanish, protección para ropa de color.", photo: "proveedor" },
  { slug: "suavizante-suavitel-2-3l", name: "Suavizante Suavitel Fresca Primavera 2.3L", category: "limpieza", presentation: "paquete", price: 2200, weight: 2300, description: "Suavizante para ropa, aroma a primavera fresca.", photo: "proveedor" },
  { slug: "suavizante-bolivar-2-3l", name: "Suavizante Bolívar Floral Doypack 2.3L", category: "limpieza", presentation: "paquete", price: 2150, weight: 2300, description: "Suavizante para ropa, aroma floral.", photo: "proveedor" },
]

/** Campos normalizados de un producto del catálogo (los usan el SQL de carga y la vista previa sin base de datos). */
export function catalogRow(item: CatalogItem, index: number) {
  const p = getPresentation(item.presentation)
  const minGrams = item.min ?? 500
  const unitWeightGrams = p.sellMode === "KG" ? 0 : (item.weight ?? 0)
  if (p.sellMode !== "KG" && unitWeightGrams <= 0) throw new Error(`Falta el peso de ${item.slug}`)
  return {
    slug: item.slug,
    name: item.name,
    description: item.description,
    categorySlug: item.category,
    imageUrl: item.photo ? `/products/${item.slug}.png` : null,
    sellMode: p.sellMode,
    unitLabel: p.unitLabel(unitWeightGrams),
    unitShort: p.unitShort,
    priceCents: item.price,
    minGrams,
    stepGrams: minGrams === 1000 ? 500 : minGrams,
    unitWeightGrams,
    sortOrder: index + 1,
  }
}
