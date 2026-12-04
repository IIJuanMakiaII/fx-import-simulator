import { Icon } from "./Icon";

export function MethodologyNotes() {
  return (
    <section className="methodology-block">
      <details>
        <summary>
          <span>Metodología y Supuestos Cuantitativos</span>
          <Icon name="arrowDown" size={15} />
        </summary>
        <div className="methodology-content">
          <article>
            <h3>Liquidación aduanera</h3>
            <p>
              CIF en USD = FOB + flete + seguro; CIF en COP = CIF USD × TRM.
              El arancel se calcula sobre CIF en COP. La base gravable del IVA
              modelada es CIF + arancel y el IVA es 19% de esa base. El costo
              puesto en bodega suma CIF, arancel y gastos locales; agrega el IVA
              solo cuando se desmarca «IVA descontable».
            </p>
          </article>
          <article>
            <h3>Proyección cambiaria</h3>
            <p>
              El GBM proyecta la TRM terminal como S₀ × exp[(μ − σ²/2) × T/360
              + σ × √(T/360) × Z], con Z estándar obtenido por Box–Muller.
              μ se aproxima por la diferencia entre las tasas ingresadas de
              Banrep y Fed/SOFR; σ es la volatilidad anualizada. Se usan 2.000
              escenarios con semilla fija para hacer reproducible la comparación.
              El CFaR es el percentil 95 del sobrecosto frente al costo Spot,
              limitado a cero si el percentil resulta favorable.
              La tabla de sensibilidad usa Spot como base y calcula TRM a −1σ,
              Spot, +1σ, +2σ y +3σ según la volatilidad acumulada del plazo:
              Spot × exp(z × σ × √(T/360)). Luego cruza esos niveles con
              aumentos de 15% y 30% en flete y gastos locales.
            </p>
          </article>
          <article>
            <h3>Forward NDF y puntos</h3>
            <p>
              La tasa indicativa aplica paridad cubierta con tasas simples:
              F₀ = S₀ × [1 + rCOP × (T/360)] / [1 + rUSD × (T/360)].
              Los puntos forward en COP/USD son F₀ − S₀; con Banrep por encima
              de Fed/SOFR, la prima se suma al Spot. El margen fijo supone que
              toda la exposición USD se cubre a esa tasa y no incluye basis,
              spreads, comisiones, garantías ni riesgo de contraparte.
            </p>
          </article>
          <p className="methodology-caveat">
            Los casos y la sensibilidad son referencias de análisis, no una
            liquidación DIAN ni una cotización. La subpartida, el país de origen,
            la ruta logística y el tratamiento del IVA deben validarse para cada
            operación; el IVA descontable depende de la situación tributaria del importador.
          </p>
        </div>
      </details>
    </section>
  );
}
