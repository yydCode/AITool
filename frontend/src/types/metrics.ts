export interface MetricsFunnelDTO {
  visitors: number;
  registered: number;
  activated: number;
  paid: number;
  repurchased: number;
}

export interface MetricsRetentionDTO {
  base_users: number;
  day_1: number;
  day_7: number;
  day_30: number;
}

export interface MetricsCostDTO {
  total_cost: number;
  average_cost_per_success: number;
  success_rate: number;
  total_requests: number;
  success_requests: number;
}

export interface MetricsDictionaryItemDTO {
  key: string;
  stage: string;
  description: string;
}

export interface MetricsDashboardDTO {
  funnel: MetricsFunnelDTO;
  retention: MetricsRetentionDTO;
  cost: MetricsCostDTO;
  dictionary: MetricsDictionaryItemDTO[];
  subscription: Record<string, number>;
  recent_credit_ledger: Array<Record<string, unknown>>;
  recent_usage: Array<Record<string, unknown>>;
}
