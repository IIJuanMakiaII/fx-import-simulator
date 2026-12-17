# Simulador de riesgo cambiario USD/COP

Aplicación de análisis para importadores colombianos. Estima el costo nacionalizado de una operación y compara la exposición al dólar Spot con contratos Forward NDF mediante escenarios Monte Carlo, pruebas de estrés y recomendaciones de cobertura.

> **Uso indicativo:** los resultados son simulaciones con supuestos editables; no son una cotización bancaria, asesoría financiera ni una declaración oficial ante la DIAN. Valida la subpartida, origen, arancel e impuestos aplicables a cada operación.

## Funcionalidades

- Consulta la TRM publicada en [Datos Abiertos Colombia](https://www.datos.gov.co/resource/32sa-8pi3.json). Si la fuente no responde o entrega datos inválidos, la API utiliza un respaldo de **4.250 COP/USD** e identifica ese estado.
- Calcula CIF, arancel, IVA, costo puesto en bodega, costo unitario, margen y TRM de equilibrio.
- Simula **2.000 escenarios** de TRM y muestra margen esperado, probabilidad de pérdida, distribución de márgenes y CFaR al 95%.
- Compara la tasa Forward indicativa y el margen que resultaría al fijar el precio del dólar.
- Presenta cuatro casos ilustrativos: Spot sin cobertura, Forward 50% / Spot 50%, Forward 100% y operación inviable. La recomendación se recalcula con la TRM y los parámetros seleccionados.
- Cruza el margen con escenarios de TRM ajustados al plazo y a la volatilidad, además de aumentos de 15% y 30% en flete y gastos locales.

## Motor cuantitativo

### Liquidación aduanera modelada

El costo en aduana parte del valor CIF:

```text
CIF_USD = FOB_USD + Flete_USD + Seguro_USD
CIF_COP = CIF_USD × TRM
Arancel_COP = CIF_COP × (arancel_pct / 100)
Base_IVA_COP = CIF_COP + Arancel_COP
IVA_COP = Base_IVA_COP × 19%
```

El costo puesto en bodega suma CIF en COP, arancel y gastos locales. El IVA se suma únicamente cuando no es descontable. El costo unitario divide ese total entre las unidades importadas; el margen es la diferencia entre el precio de venta y costo unitario, expresada como porcentaje del precio de venta.

La TRM de equilibrio resuelve el tipo de cambio al que el margen llega a cero, manteniendo constantes los demás datos ingresados.

### Simulación Monte Carlo con GBM

La TRM terminal se modela con Movimiento Browniano Geométrico:

```text
S_T = S_0 × exp[(μ − 0.5 × σ²) × T + σ × √T × Z]
T   = días / 360
μ   = (tasa COP − tasa USD) / 100
σ   = volatilidad anualizada / 100
```

`Z` es una variable normal estándar generada con Box–Muller. Se ejecutan 2.000 escenarios con una semilla fija para que los resultados sean reproducibles al mantener iguales los parámetros.

- **Margen esperado:** promedio del margen neto de los escenarios.
- **Probabilidad de pérdida:** proporción de escenarios con margen neto menor que cero.
- **CFaR 95%:** percentil 95 del sobrecosto frente al costo Spot; se limita a cero si el percentil es favorable.

### Forward NDF por paridad cubierta

La tasa se estima con tasas simples y base de 360 días:

```text
Forward = Spot × [1 + tasa_COP × (días / 360)]
                 / [1 + tasa_USD × (días / 360)]
Puntos Forward = Forward − Spot
```

El margen Forward se calcula volviendo a valorar la liquidación aduanera a la tasa Forward. El modelo no incluye basis, spreads bancarios, comisiones, garantías ni riesgo de contraparte.

### Sensibilidad TRM × costos

La matriz conserva la TRM Spot como punto central. Los otros niveles aplican movimientos de volatilidad acumulada al horizonte:

```text
TRM_z = Spot × exp(z × σ × √(días / 360))
z = −1, 0, +1, +2, +3
```

Cada nivel se cruza con el costo base y aumentos de 15% y 30% en flete y gastos locales. Por eso, los niveles de TRM y los márgenes de la tabla cambian al modificar plazo o volatilidad. Esta prueba de estrés se centra en Spot y no incorpora el drift de tasas usado por el GBM.

## Criterios de diagnóstico

El motor prioriza la viabilidad del Forward: si fijar el dólar deja margen menor o igual a cero, identifica la operación como no viable. Con margen Forward positivo, recomienda cobertura total si la probabilidad de pérdida es al menos 20%; cobertura parcial si la probabilidad de pérdida es al menos 5% o el CFaR supera 5% del costo Spot; y mantener exposición Spot cuando ambos indicadores estén por debajo de esos umbrales.

## Stack y ejecución local

- Next.js 16 App Router y TypeScript
- React 19, Tailwind CSS 4
- Lucide React y componentes shadcn/ui

Requiere Node.js compatible con Next.js 16 y npm:

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Comandos disponibles:

```bash
npm run lint
npm run build
npm run start
```

## Estructura principal

```text
src/
├── app/
│   ├── api/trm/route.ts       # Consulta de TRM y respaldo
│   └── page.tsx               # Entrada del simulador
├── components/finance/        # Parámetros, gráficos, matriz y diagnóstico
└── lib/finance/
    ├── customs.ts             # Nacionalización y punto de equilibrio
    ├── hedging.ts             # Forward y margen NDF
    └── monteCarlo.ts          # GBM, métricas e histograma
```
