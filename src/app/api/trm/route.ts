const TRM_ENDPOINT =
  "https://www.datos.gov.co/resource/32sa-8pi3.json?$limit=1&$order=vigenciadesde DESC";
const USD_EXCHANGE_RATES_ENDPOINT = "https://open.er-api.com/v6/latest/USD";
const FALLBACK_TRM = 4250;
const REQUEST_HEADERS = {
  Accept: "application/json",
  "User-Agent": "Mozilla/5.0",
};

interface TrmRecord {
  valor?: string | number;
  vigenciadesde?: string;
}

interface ExchangeRatesResponse {
  result?: string;
  conversion_rates?: {
    COP?: number;
  };
  time_last_update_utc?: string;
}

interface TrmResult {
  trm: number;
  vigenciaDesde: string | null;
  fuente: string;
  fallback: boolean;
}

async function fetchOfficialTrm(): Promise<TrmResult> {
  const response = await fetch(TRM_ENDPOINT, {
    cache: "no-store",
    headers: REQUEST_HEADERS,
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

  return {
    trm,
    vigenciaDesde: latest?.vigenciadesde ?? null,
    fuente: "Datos Abiertos Colombia",
    fallback: false,
  };
}

async function fetchReferenceRate(): Promise<TrmResult> {
  const response = await fetch(USD_EXCHANGE_RATES_ENDPOINT, {
    cache: "no-store",
    headers: REQUEST_HEADERS,
    signal: AbortSignal.timeout(5_000),
  });

  if (!response.ok) {
    throw new Error(`La consulta de tasa de referencia respondió con estado ${response.status}.`);
  }

  const data = (await response.json()) as ExchangeRatesResponse;
  const trm = Number(data.conversion_rates?.COP);

  if (data.result !== "success" || !Number.isFinite(trm) || trm <= 0) {
    throw new Error("La fuente secundaria no entregó una tasa USD/COP válida.");
  }

  const updateDate = data.time_last_update_utc
    ? new Date(data.time_last_update_utc)
    : null;

  return {
    trm,
    vigenciaDesde:
      updateDate && !Number.isNaN(updateDate.getTime())
        ? updateDate.toISOString()
        : null,
    fuente: "ExchangeRate-API · referencia de mercado (no es TRM oficial)",
    fallback: true,
  };
}

function trmResponse(result: TrmResult): Response {
  return Response.json(result, {
    headers: {
      "Cache-Control": "no-store, max-age=0",
    },
  });
}

export async function GET(): Promise<Response> {
  try {
    return trmResponse(await fetchOfficialTrm());
  } catch {
    try {
      return trmResponse(await fetchReferenceRate());
    } catch {
      return trmResponse({
        trm: FALLBACK_TRM,
        vigenciaDesde: null,
        fuente: "Respaldo fijo · sin conexión",
        fallback: true,
      });
    }
  }
}
