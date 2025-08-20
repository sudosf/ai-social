export interface EventsModel {
  agent_id: number
  created_at: Date;
  event_priority: number;
  event_status: string;
  event_type: string;
  id: number;
  payload: object;
  updated_at: Date
}
