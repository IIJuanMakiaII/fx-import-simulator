import { Icon } from "./Icon";
import { formatCop, numberFormatter } from "./finance-format";

interface ExecutiveDiagnosticProps {
  lossProbabilityPct: number;
  cashFlowAtRisk95Cop: number;
  spotLandedCostCop: number;
  forwardRate: number;
  forwardMarginPct: number;
}

export function ExecutiveDiagnostic({
  lossProbabilityPct,
  cashFlowAtRisk95Cop,
  spotLandedCostCop,
  forwardRate,
  forwardMarginPct,
}: ExecutiveDiagnosticProps) {
  const cfarPctSobreCosto =
    spotLandedCostCop > 0
      ? (cashFlowAtRisk95Cop / spotLandedCostCop) * 100
      : 0;
  const level =
    forwardMarginPct <= 0
      ? 4
      : lossProbabilityPct >= 20
      ? 3
      : lossProbabilityPct >= 5 || cfarPctSobreCosto >= 5
        ? 2
        : 1;
  const title = level === 1
    ? "No hace falta fijar el precio del dólar"
    : level === 2
      ? "Fijar el precio del dólar para la mitad de la compra"
      : level === 3
        ? "Fijar el precio del dólar para toda la compra"
        : "No habría ganancia, incluso fijando el dólar";
  const tone = level === 1
    ? "diagnostic-spot"
    : level === 2
      ? "diagnostic-partial"
      : level === 3
        ? "diagnostic-full"
        : "diagnostic-critical";
  const tagTone = level === 1
    ? "diagnostic-tag-spot"
    : level === 2
      ? "diagnostic-tag-partial"
      : level === 3
        ? "diagnostic-tag-full"
        : "diagnostic-tag-critical";
  const icon = level === 1 ? "trend" : level === 2 ? "shield" : "warning";
  const forwardOutcome = forwardMarginPct < 0
    ? `La venta no alcanzaría a cubrir el costo y la pérdida sería ${numberFormatter.format(Math.abs(forwardMarginPct))}% del precio de venta.`
    : "La venta apenas cubriría el costo, sin dejar ganancia.";
  const description = level === 1
    ? `En los 2.000 escenarios simulados, la venta alcanza para cubrir los costos. En uno desfavorable, la compra podría encarecerse unos ${formatCop(cashFlowAtRisk95Cop)} (${numberFormatter.format(cfarPctSobreCosto)}% del costo de hoy). Con estos datos, no hace falta pagar por un contrato para fijar el precio del dólar. La simulación es una estimación, no una garantía.`
    : level === 2
      ? `El modelo estima una posibilidad de ${numberFormatter.format(lossProbabilityPct)}% de que la venta no alcance a cubrir los costos. En un escenario desfavorable, la compra podría encarecerse unos ${formatCop(cashFlowAtRisk95Cop)} (${numberFormatter.format(cfarPctSobreCosto)}% del costo de hoy). Un contrato puede fijar el dólar en ${numberFormatter.format(forwardRate)} COP/USD para la mitad de la compra y limitar ese aumento; la otra mitad podría costar menos si el dólar baja. Con esa tasa, la ganancia estimada es ${numberFormatter.format(forwardMarginPct)}%.`
      : level === 3
        ? `El modelo estima una posibilidad de ${numberFormatter.format(lossProbabilityPct)}% de que la venta no cubra los costos si pagas al precio del dólar del día. Un contrato puede fijar el dólar en ${numberFormatter.format(forwardRate)} COP/USD para toda la compra, para que sepas cuánto pagarás. Con esa tasa, la ganancia estimada es ${numberFormatter.format(forwardMarginPct)}%; a cambio, no ahorrarías si el dólar baja.`
        : `Aunque fijes el dólar en ${numberFormatter.format(forwardRate)} COP/USD, ${forwardOutcome} El contrato solo fija el precio del dólar, no corrige esta diferencia. Renegocia el precio de venta, reduce el costo de la mercancía o del transporte, o descarta la operación.`;

  return (
    <section className={`diagnostic-panel ${tone}`} aria-live="polite">
      <span className="diagnostic-icon"><Icon name={icon} size={19} /></span>
      <div className="diagnostic-copy">
        <div className="diagnostic-heading">
          <h2>{title}</h2>
          <span className={`diagnostic-tag ${tagTone}`}>Nivel {level} · {level === 1 ? "Bajo" : level === 2 ? "Moderado" : level === 3 ? "Alto" : "No viable"}</span>
        </div>
        <p>{description}</p>
        <small>Cómo se elige: si fijar el dólar deja pérdida, no conviene importar; con riesgo de pérdida de 20% o más se sugiere fijar toda la compra; con riesgo moderado o un posible aumento de costo superior al 5%, fijar la mitad; con ambos riesgos bajos, no hace falta fijarlo.</small>
      </div>
    </section>
  );
}
