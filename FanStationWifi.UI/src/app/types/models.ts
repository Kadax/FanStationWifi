// Profile models
export interface ProfileDTO {
  id: number;
  name: string;
  isActive: boolean;
  order: number;
  createAt: string;
  updateAt: string;
  settings?: SettingsDTO;
  periods?: PeriodDTO[];
}

export interface ProfileCreateDTO {
  name: string;
  isActive?: boolean;
  order?: number;
}

// Sensor models
export interface SensorDTO {
  id: number;
  name: string;
  isActive: boolean;
  order?: number;
  type?: SensorTypeDTO;
  typeId: number;
  source?: string;
  sensorExtID?: string;
  createAt: string;
  updateAt: string;
}

export interface SensorCreateDTO {
  name: string;
  isActive?: boolean;
  typeId: number;
  source?: string;
  sensorExtID?: string;
  order?: number;
}

// SensorType models
export interface SensorTypeDTO {
  id: number;
  name: string;
  description?: string;
  source?: string;
  createAt: string;
  updateAt: string;
  sensors?: SensorDTO[];
}

export interface SensorTypeCreateDTO {
  name: string;
  description?: string;
  source?: string;
}

// Period models
export interface PeriodDTO {
  id: number;
  profileId: number;
  name: string;
  maxSpeed: number;
  start: string;
  end: string;
  createAt: string;
  updateAt: string;
}

export interface PeriodCreateDTO {
  name: string;
  maxSpeed: number;
  start: string;
  end: string;
}

// Settings models
export interface SettingsDTO {
  id: number;
  profileId: number;
  name: string;
  givenTemperature: number;
  maxSpeed: number;
  periodUpdete: number;
  isAuto: boolean;
  minDelta?: number;
  maxDelta?: number;
  maxDeltaExternal?: number;
  minExternal?: number;
  topDelteRoom?: number;
  minRoom?: number;
  createAt: string;
  updateAt: string;
}

export interface SettingsCreateDTO {
  name?: string;
  givenTemperature: number;
  maxSpeed: number;
  periodUpdete: number;
  isAuto: boolean;
  minDelta?: number;
  maxDelta?: number;
  maxDeltaExternal?: number;
  minExternal?: number;
  topDelteRoom?: number;
  minRoom?: number;
}