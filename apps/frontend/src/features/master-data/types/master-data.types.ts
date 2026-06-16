export interface LocationOption {
  id: string;
  floorNo: number;
  roomCode: string;
  roomName: string;
  description?: string;
}

export interface CategoryOption {
  id: string;
  code: string;
  name: string;
  description?: string;
}

export interface PriorityOption {
  id: string;
  code: string;
  name: string;
  weight: number;
  defaultSlaHours: number;
  description?: string;
}
