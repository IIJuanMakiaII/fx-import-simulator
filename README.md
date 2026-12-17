# Simulador de Riesgo Cambiario USD/COP y Costeo de Importaciones

[![Demo en vivo](https://img.shields.io/badge/Demo_en_vivo-Vercel-0369A1?style=for-the-badge&logo=vercel&logoColor=white)](https://fx-import-simulator.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-App_Router-0F172A?style=for-the-badge&logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-0369A1?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![TRM Colombia](https://img.shields.io/badge/Datos-TRM_Datos_Abiertos_CO-15803D?style=for-the-badge)](https://www.datos.gov.co)

> **Mesa interactiva de análisis cambiario y liquidación aduanera** para importadores en Colombia. Integra consulta de la **TRM oficial**, cascada de nacionalización, simulación **Monte Carlo (2.000 escenarios GBM)**, **CFaR 95%** y comparación frente a coberturas **Forward NDF** hasta **360 días**.

*Uso indicativo: los resultados son simulaciones con supuestos editables; no constituyen cotización bancaria, asesoría financiera ni declaración oficial ante la DIAN.*

---

## Capacidades principales

- **TRM Spot en vivo con respaldo automático:** Consulta la tasa oficial publicada en **Datos Abiertos Colombia** vía API interna (`/api/trm`). Si la fuente externa no responde o entrega datos inválidos, utiliza un respaldo de `4.250 COP/USD` e indica explícitamente el estado en pantalla.
- **Cascada aduanera colombiana auditable:** Modela paso a paso el costo nacionalizado y permite inspeccionarlo desde el modal **"Ver cascada aduanera detallada"**:
  $$\text{CIF}_{\text{USD}} = \text{FOB}_{\text{USD}} + \text{Flete}_{\text{USD}} + \text{Seguro}_{\text{USD}}$$
  $$\text{Costo en Bodega} = \text{CIF}_{\text{COP}} + \text{Arancel} + \text{IVA} + \text{Gastos Locales}$$
- **Motor estocástico Monte Carlo (GBM):** Ejecuta **2.000 trayectorias** de TRM ajustadas por horizonte (**30, 60, 90, 180 y 360 días**) y volatilidad anualizada, calculando margen neto esperado, **TRM de equilibrio**, probabilidad de pérdida, histograma de distribución de márgenes y **CFaR 95%** (*Cash Flow at Risk* al 95% de confianza).
- **Comparativa de estrategias de cobertura:** Evalúa **Spot sin cobertura**, **Forward 50% / Spot 50%**, **Forward 100%** y detección de **operación inviable**, actualizando la recomendación en tiempo real.
- **Pruebas de estrés:** Cruza el margen frente a variaciones de TRM y sobrecostos del **+15%** y **+30%** en fletes internacionales y gastos locales.

---

## Arquitectura del proyecto

```text
src/
├── app/
│   ├── api/trm/           # Endpoint con consulta a Datos Abiertos Colombia y fallback seguro
│   └── page.tsx           # Mesa editorial clara (Archivo + IBM Plex Mono)
├── components/            # KPIs, histograma HTML/CSS, barra de costos y modal de cascada aduanera
└── lib/
    └── finance/           # Cascada aduanera, Forward NDF, simulación Monte Carlo GBM y CFaR 95%
```
   
---

## Autor

**Juan Sebastián Otero Cerchar** — Estudiante de Negocios Internacionales y Economía (Universidad del Magdalena)  
[Portafolio](https://iijuanmakiaii.github.io/portfolio/) · [LinkedIn](https://www.linkedin.com/in/juan-s-otero-c/) · [GitHub](https://github.com/IIJuanMakiaII)


