import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ClimateSnapshot, VentilationState } from '../models/climate.model';

/**
 * Контракт источника данных панели.
 *
 * Реализация — `FanStationApi`, REST API FanStation (см. `swagger.json`).
 */
export interface ClimateApi {
  /** Текущее состояние системы, настройки и история температур. */
  snapshot(): Observable<ClimateSnapshot>;
  /** Включение/выключение автоматического режима (`Settings.isAuto`). */
  setAutoMode(auto: boolean): Observable<VentilationState>;
}

export const CLIMATE_API = new InjectionToken<ClimateApi>('CLIMATE_API');
