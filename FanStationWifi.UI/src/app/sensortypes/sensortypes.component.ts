import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../api/api.service';
import { MaterialModule } from '../material.module';
import { SensorTypeDTO } from '../types/models';

@Component({
  selector: 'app-sensortypes',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './sensortypes.component.html',
  styleUrl: './sensortypes.component.scss',
})
export class SensorTypesComponent implements OnInit {
  sensorTypes: SensorTypeDTO[] = [];
  isLoading = false;
  error = '';

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSensorTypes();
  }

  loadSensorTypes(): void {
    this.isLoading = true;
    this.error = '';
    this.apiService.getSensorTypes().subscribe({
      next: (data) => {
        this.sensorTypes = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Ошибка при загрузке типов сенсоров';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  create(): void {
    this.router.navigate(['/sensortypes/create']);
  }

  edit(id: number): void {
    this.router.navigate(['/sensortypes', id]);
  }

  deleteSensorType(id: number): void {
    if (confirm('Вы уверены, что хотите удалить этот тип сенсора?')) {
      this.apiService.deleteSensorType(id).subscribe({
        next: () => this.loadSensorTypes(),
        error: (err) => {
          alert('Ошибка при удалении типа сенсора');
          console.error(err);
        },
      });
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('ru-RU');
  }
}