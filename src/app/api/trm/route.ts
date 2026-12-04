const TRM_ENDPOINT =
  "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde DESC";
const FALLBACK_TRM = 4250;

interface TrmRecord {
  valor?: string | number;
  vigenciadesde?: string;
}

export async function GET(): Promise<Response> {
  try {
    const response = await fetch(TRM_ENDPOINT, {
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      throw new Error(`La consulta de TRM respondió con estado ${response.status}.`);
    }

    const records = (await response.json()) as TrmRecord[];
    const latest = records[0];
    const trm = Number(latest?.valor);

    if (!Number.isFinite(trm) || trm <= 0) {
      throw new Error("La fuente oficial no entregó un valor TRM válido.");
    }

    return Response.json({
      trm,
      vigenciaDesde: latest?.vigenciadesde ?? null,
      fuente: "Datos Abiertos Colombia",
      fallback: false,
    });
  } catch {
    return Response.json({
      trm: FALLBACK_TRM,
      vigenciaDesde: null,
      fuente: "Valor de respaldo",
      fallback: true,
    });
  }
}
