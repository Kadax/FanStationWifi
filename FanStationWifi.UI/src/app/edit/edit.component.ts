import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from '../api/api.service';
import { MaterialModule } from '../material.module';
import {
  ProfileDTO,
  SensorDTO,
  SensorTypeDTO,
  PeriodDTO,
  SettingsDTO,
} from '../types/models';

interface FormField {
  name: string;
  label: string;
  type: string;
  required?: boolean;
  min?: number;
  max?: number;
  defaultValue?: any;
}

@Component({
  selector: 'app-edit',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MaterialModule],
  templateUrl: './edit.component.html',
  styleUrl: './edit.component.scss',
})
export class EditComponent implements OnInit {
  form!: FormGroup;
  isEditMode = false;
  entityType = '';
  entityId!: number;
  profileId?: number;
  formFields: FormField[] = [];

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private apiService: ApiService
  ) {}

  ngOnInit(): void {
    this.entityType = this.route.snapshot.url[0]?.path ?? '';

    const idParam = this.route.snapshot.paramMap.get('id');
    const profileIdParam = this.route.snapshot.paramMap.get('profileId');

    if (idParam && idParam !== 'create') {
      this.entityId = Number(idParam);
      this.isEditMode = true;
    }

    if (profileIdParam) {
      this.profileId = Number(profileIdParam);
    }

    this.formFields = this.getDefaultFields();
    this.buildForm();

    if (this.isEditMode) {
      this.loadEntity();
    } else {
      this.setDefaults();
    }
  }

  buildForm(): void {
    const group: Record<string, any> = {};
    for (const field of this.formFields) {
      group[field.name] = ['', this.getValidators(field)];
    }
    this.form = this.fb.group(group);
  }

  getValidators(field: FormField): any[] {
    const validators = [];
    if (field.required) validators.push(Validators.required);
    if (field.type === 'number') {
      if (field.min !== undefined) validators.push(Validators.min(field.min));
      if (field.max !== undefined) validators.push(Validators.max(field.max));
    }
    return validators;
  }

  setDefaults(): void {
    for (const field of this.formFields) {
      if (field.defaultValue !== undefined) {
        this.form.get(field.name)?.setValue(field.defaultValue);
      }
    }
  }

  loadEntity(): void {
    switch (this.entityType) {
      case 'profiles':
        this.apiService.getProfileById(this.entityId).subscribe({
          next: (data) => this.form.patchValue(data),
          error: (err) => this.handleError('Ошибка загрузки профиля', err),
        });
        break;
      case 'sensors':
        this.apiService.getSensorById(this.entityId).subscribe({
          next: (data) => this.form.patchValue(data),
          error: (err) => this.handleError('Ошибка загрузки сенсора', err),
        });
        break;
      case 'sensortypes':
        this.apiService.getSensorTypeById(this.entityId).subscribe({
          next: (data) => this.form.patchValue(data),
          error: (err) => this.handleError('Ошибка загрузки типа сенсора', err),
        });
        break;
      case 'periods':
        this.apiService.getPeriodById(this.entityId).subscribe({
          next: (data) => {
            this.profileId = data.profileId;
            this.form.patchValue(data);
          },
          error: (err) => this.handleError('Ошибка загрузки периода', err),
        });
        break;
      case 'settings':
        if (this.profileId) {
          this.apiService.getSettings(this.profileId).subscribe({
            next: (data) => this.form.patchValue(data),
            error: (err) => this.handleError('Ошибка загрузки настроек', err),
          });
        }
        break;
    }
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    const formData = this.form.value;

    switch (this.entityType) {
      case 'profiles':
        if (this.isEditMode) {
          this.apiService.updateProfile(this.entityId, formData).subscribe({
            next: () => this.router.navigate(['/profiles']),
            error: (err) => this.handleError('Ошибка сохранения', err),
          });
        } else {
          this.apiService.createProfile(formData).subscribe({
            next: () => this.router.navigate(['/profiles']),
            error: (err) => this.handleError('Ошибка создания', err),
          });
        }
        break;

      case 'sensors':
        if (this.isEditMode) {
          this.apiService.updateSensor(this.entityId, formData).subscribe({
            next: () => this.router.navigate(['/sensors']),
            error: (err) => this.handleError('Ошибка сохранения', err),
          });
        } else {
          this.apiService.createSensor(formData).subscribe({
            next: () => this.router.navigate(['/sensors']),
            error: (err) => this.handleError('Ошибка создания', err),
          });
        }
        break;

      case 'sensortypes':
        if (this.isEditMode) {
          this.apiService.updateSensorType(this.entityId, formData).subscribe({
            next: () => this.router.navigate(['/sensortypes']),
            error: (err) => this.handleError('Ошибка сохранения', err),
          });
        } else {
          this.apiService.createSensorType(formData).subscribe({
            next: () => this.router.navigate(['/sensortypes']),
            error: (err) => this.handleError('Ошибка создания', err),
          });
        }
        break;

      case 'periods':
        if (this.isEditMode) {
          this.apiService.updatePeriod(this.entityId, formData).subscribe({
            next: () => this.router.navigate(['/periods']),
            error: (err) => this.handleError('Ошибка сохранения', err),
          });
        } else if (this.profileId) {
          this.apiService.createPeriod(this.profileId, formData).subscribe({
            next: () => this.router.navigate(['/periods']),
            error: (err) => this.handleError('Ошибка создания', err),
          });
        }
        break;

      case 'settings':
        if (this.profileId) {
          if (this.isEditMode) {
            this.apiService.updateSettings(this.profileId, formData).subscribe({
              next: () => this.router.navigate(['/settings']),
              error: (err) => this.handleError('Ошибка сохранения', err),
            });
          } else {
            this.apiService.createSettings(this.profileId, formData).subscribe({
              next: () => this.router.navigate(['/settings']),
              error: (err) => this.handleError('Ошибка создания', err),
            });
          }
        }
        break;
    }
  }

  onCancel(): void {
    this.router.navigate([`/${this.entityType}`]);
  }

  private handleError(message: string, err: any): void {
    console.error(message, err);
    alert(message);
  }

  getDefaultFields(): FormField[] {
    switch (this.entityType) {
      case 'profiles':
        return [
          { name: 'name', label: 'Название', type: 'text', required: true },
          { name: 'isActive', label: 'Активен', type: 'checkbox', defaultValue: true },
          { name: 'order', label: 'Порядок', type: 'number', defaultValue: 0, min: 0 },
        ];
      case 'sensors':
        return [
          { name: 'name', label: 'Название', type: 'text', required: true },
          { name: 'isActive', label: 'Активен', type: 'checkbox', defaultValue: true },
          { name: 'typeId', label: 'ID типа сенсора', type: 'number', required: true, min: 1 },
          { name: 'source', label: 'Источник', type: 'text' },
          { name: 'sensorExtID', label: 'Внешний ID', type: 'text' },
          { name: 'order', label: 'Порядок', type: 'number', defaultValue: 0, min: 0 },
        ];
      case 'sensortypes':
        return [
          { name: 'name', label: 'Название', type: 'text', required: true },
          { name: 'description', label: 'Описание', type: 'text' },
          { name: 'source', label: 'Источник', type: 'text' },
        ];
      case 'periods':
        return [
          { name: 'name', label: 'Название', type: 'text', required: true },
          { name: 'maxSpeed', label: 'Макс. скорость', type: 'number', required: true, min: 0 },
          { name: 'start', label: 'Начало (HH:mm:ss)', type: 'time', required: true },
          { name: 'end', label: 'Конец (HH:mm:ss)', type: 'time', required: true },
        ];
      case 'settings':
        return [
          { name: 'name', label: 'Название', type: 'text' },
          { name: 'givenTemperature', label: 'Заданная температура', type: 'number', required: true, min: -50, max: 150 },
          { name: 'maxSpeed', label: 'Макс. скорость', type: 'number', required: true, min: 0, max: 100 },
          { name: 'periodUpdete', label: 'Период обновления (сек)', type: 'number', required: true, min: 1 },
          { name: 'isAuto', label: 'Авто-режим', type: 'checkbox', defaultValue: true },
          { name: 'minDelta', label: 'Мин. дельта', type: 'number', min: 0 },
          { name: 'maxDelta', label: 'Макс. дельта', type: 'number', min: 0 },
          { name: 'maxDeltaExternal', label: 'Макс. дельта внеш.', type: 'number', min: 0 },
          { name: 'minExternal', label: 'Мин. внеш.', type: 'number', min: 0 },
          { name: 'topDelteRoom', label: 'Топ дельта помещения', type: 'number', min: 0 },
          { name: 'minRoom', label: 'Мин. помещение', type: 'number', min: 0 },
        ];
      default:
        return [];
    }
  }

  get title(): string {
    const names: Record<string, string> = {
      profiles: 'профиля',
      sensors: 'сенсора',
      sensortypes: 'типа сенсора',
      periods: 'периода',
      settings: 'настроек',
    };
    return this.isEditMode
      ? `Редактирование ${names[this.entityType] ?? ''}`
      : `Создание ${names[this.entityType] ?? ''}`;
  }
}