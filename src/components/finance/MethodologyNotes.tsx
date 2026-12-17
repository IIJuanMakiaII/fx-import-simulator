"use client";

import { BookOpen } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

export function MethodologyDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="button methodology-trigger"
          aria-label="Abrir metodología y fórmulas"
        >
          <BookOpen aria-hidden="true" />
          <span>Metodología y fórmulas</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="methodology-dialog-content"
        aria-describedby="methodology-description"
      >
        <DialogHeader className="methodology-dialog-header">
          <Badge variant="outline" className="methodology-dialog-badge">
            Modelo indicativo · base 360 días
          </Badge>
          <DialogTitle>Metodología y fórmulas</DialogTitle>
          <DialogDescription id="methodology-description">
            Supuestos y ecuaciones que sustentan el costeo, la proyección cambiaria y la cobertura NDF.
          </DialogDescription>
        </DialogHeader>

        <Separator className="methodology-separator" />

        <Tabs defaultValue="customs" className="methodology-tabs">
          <TabsList className="methodology-tabs-list" aria-label="Secciones de metodología">
            <TabsTrigger value="customs">Liquidación aduanera</TabsTrigger>
            <TabsTrigger value="gbm">Proyección GBM</TabsTrigger>
            <TabsTrigger value="forward">Forward NDF</TabsTrigger>
          </TabsList>

          <TabsContent value="customs" className="methodology-tab-content">
            <section className="methodology-section">
              <div>
                <h3>Cascada de nacionalización</h3>
                <p>
                  El arancel se aplica sobre el valor CIF convertido a pesos colombianos. La base gravable del IVA suma CIF y arancel; el costo incorpora el IVA únicamente cuando no es descontable.
                </p>
              </div>
              <pre><code>{`CIF_USD = FOB_USD + Flete_USD + Seguro_USD
CIF_COP = CIF_USD × TRM
Arancel_COP = CIF_COP × (arancelPct / 100)
Base_IVA_COP = CIF_COP + Arancel_COP
IVA_COP = Base_IVA_COP × 0,19
Landed_Cost_COP = CIF_COP + Arancel_COP
                  + Gastos_Locales_COP
                  + (IVA descontable ? 0 : IVA_COP)
Costo_Unitario_COP = Landed_Cost_COP / unidades
Margen_Neto_Pct = (precioVenta − costoUnitario)
                  / precioVenta × 100`}</code></pre>
            </section>
          </TabsContent>

          <TabsContent value="gbm" className="methodology-tab-content">
            <section className="methodology-section">
              <div>
                <h3>Escenarios de TRM a vencimiento</h3>
                <p>
                  El movimiento browniano geométrico genera 2.000 TRM terminales. La variable Z se obtiene mediante Box–Muller; el drift μ corresponde al diferencial de tasas ingresado y la volatilidad σ es anualizada.
                </p>
              </div>
              <pre><code>{`S_T = S_0 × exp[(μ − 0,5 × σ²) × (T/360)
                + σ × √(T/360) × Z]
Z ~ N(0, 1)
Margen_i = margen neto calculado a TRM_i
Pérdida = escenarios con Margen_i < 0 / 2.000
CFaR_95 = max(0, percentil_95(sobrecosto vs. Spot))`}</code></pre>
              <p>
                La matriz de sensibilidad cruza shocks de TRM dependientes del plazo y la volatilidad con aumentos de 15% y 30% en flete y gastos locales.
              </p>
            </section>
          </TabsContent>

          <TabsContent value="forward" className="methodology-tab-content">
            <section className="methodology-section">
              <div>
                <h3>Paridad cubierta de tasas</h3>
                <p>
                  La tasa NDF indicativa se calcula con tasas simples en COP y USD. Los puntos forward son la diferencia entre la tasa pactada y la TRM Spot; el margen garantizado se recalcula a la tasa forward para toda la exposición cubierta.
                </p>
              </div>
              <pre><code>{`F_0 = S_0 × [1 + r_COP × (T/360)]
            / [1 + r_USD × (T/360)]
Puntos_Forward = F_0 − S_0
Margen_Forward = margen neto evaluado a TRM = F_0`}</code></pre>
              <p>
                El cálculo no incluye basis, spreads, comisiones, garantías ni riesgo de contraparte. No representa una cotización bancaria.
              </p>
            </section>
          </TabsContent>
        </Tabs>

        <Separator className="methodology-separator" />

        <Accordion type="single" collapsible className="methodology-limitations">
          <AccordionItem value="limitations">
            <AccordionTrigger>Alcances y limitaciones del modelo</AccordionTrigger>
            <AccordionContent>
              Los casos y la sensibilidad son referencias de análisis, no una liquidación DIAN ni una cotización. La subpartida, el país de origen, la ruta logística y el tratamiento del IVA deben validarse para cada operación; la procedencia y descontabilidad del IVA dependen de la situación tributaria del importador.
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </DialogContent>
    </Dialog>
  );
}
