export type TrackingEvent = {
  status: string;
  location?: string;
  occurredAt?: string;
};

export async function getTrackingEvents(code: string): Promise<TrackingEvent[]> {
  if (!code) {
    return [];
  }

  // Correios has multiple contract-dependent APIs. Keep the adapter isolated so
  // production credentials can swap this mock without touching route code.
  return [
    {
      status: "Codigo de rastreio gerado",
      occurredAt: new Date().toISOString(),
    },
  ];
}
