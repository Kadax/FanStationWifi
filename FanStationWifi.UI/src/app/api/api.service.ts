import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  ProfileDTO,
  ProfileCreateDTO,
  SensorDTO,
  SensorCreateDTO,
  SensorTypeDTO,
  SensorTypeCreateDTO,
  PeriodDTO,
  PeriodCreateDTO,
  SettingsDTO,
  SettingsCreateDTO,
} from '../types/models';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private apiUrl = 'https://localhost:7109/api';

  constructor(private http: HttpClient) {}

  // Profile
  getProfiles(): Observable<ProfileDTO[]> {
    return this.http.get<ProfileDTO[]>(`${this.apiUrl}/profiles`);
  }

  getProfileById(id: number): Observable<ProfileDTO> {
    return this.http.get<ProfileDTO>(`${this.apiUrl}/profiles/${id}`);
  }

  createProfile(dto: ProfileCreateDTO): Observable<ProfileDTO> {
    return this.http.post<ProfileDTO>(`${this.apiUrl}/profiles`, dto);
  }

  updateProfile(id: number, dto: ProfileCreateDTO): Observable<ProfileDTO> {
    return this.http.put<ProfileDTO>(`${this.apiUrl}/profiles/${id}`, dto);
  }

  deleteProfile(id: number): Observable<boolean> {
    return this.http.delete(`${this.apiUrl}/profiles/${id}`).pipe(map(() => true));
  }

  // Sensor
  getSensors(): Observable<SensorDTO[]> {
    return this.http.get<SensorDTO[]>(`${this.apiUrl}/sensors`);
  }

  getSensorById(id: number): Observable<SensorDTO> {
    return this.http.get<SensorDTO>(`${this.apiUrl}/sensors/${id}`);
  }

  createSensor(dto: SensorCreateDTO): Observable<SensorDTO> {
    return this.http.post<SensorDTO>(`${this.apiUrl}/sensors`, dto);
  }

  updateSensor(id: number, dto: SensorCreateDTO): Observable<SensorDTO> {
    return this.http.put<SensorDTO>(`${this.apiUrl}/sensors/${id}`, dto);
  }

  deleteSensor(id: number): Observable<boolean> {
    return this.http.delete(`${this.apiUrl}/sensors/${id}`).pipe(map(() => true));
  }

  // SensorType
  getSensorTypes(): Observable<SensorTypeDTO[]> {
    return this.http.get<SensorTypeDTO[]>(`${this.apiUrl}/sensortypes`);
  }

  getSensorTypeById(id: number): Observable<SensorTypeDTO> {
    return this.http.get<SensorTypeDTO>(`${this.apiUrl}/sensortypes/${id}`);
  }

  createSensorType(dto: SensorTypeCreateDTO): Observable<SensorTypeDTO> {
    return this.http.post<SensorTypeDTO>(`${this.apiUrl}/sensortypes`, dto);
  }

  updateSensorType(id: number, dto: SensorTypeCreateDTO): Observable<SensorTypeDTO> {
    return this.http.put<SensorTypeDTO>(`${this.apiUrl}/sensortypes/${id}`, dto);
  }

  deleteSensorType(id: number): Observable<boolean> {
    return this.http.delete(`${this.apiUrl}/sensortypes/${id}`).pipe(map(() => true));
  }

  // Period
  getPeriods(profileId: number): Observable<PeriodDTO[]> {
    return this.http.get<PeriodDTO[]>(`${this.apiUrl}/periods/${profileId}`);
  }

  getPeriodById(id: number): Observable<PeriodDTO> {
    return this.http.get<PeriodDTO>(`${this.apiUrl}/periods/id/${id}`);
  }

  createPeriod(profileId: number, dto: PeriodCreateDTO): Observable<PeriodDTO> {
    return this.http.post<PeriodDTO>(`${this.apiUrl}/periods/${profileId}`, dto);
  }

  updatePeriod(id: number, dto: PeriodCreateDTO): Observable<PeriodDTO> {
    return this.http.put<PeriodDTO>(`${this.apiUrl}/periods/id/${id}`, dto);
  }

  deletePeriod(id: number): Observable<boolean> {
    return this.http.delete(`${this.apiUrl}/periods/id/${id}`).pipe(map(() => true));
  }

  // Settings
  getSettings(profileId: number): Observable<SettingsDTO> {
    return this.http.get<SettingsDTO>(`${this.apiUrl}/settings/${profileId}`);
  }

  createSettings(profileId: number, dto: SettingsCreateDTO): Observable<SettingsDTO> {
    return this.http.post<SettingsDTO>(`${this.apiUrl}/settings/${profileId}`, dto);
  }

  updateSettings(profileId: number, dto: SettingsCreateDTO): Observable<SettingsDTO> {
    return this.http.put<SettingsDTO>(`${this.apiUrl}/settings/${profileId}`, dto);
  }
}
