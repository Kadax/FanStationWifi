import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../api/api.service';
import { MaterialModule } from '../material.module';
import { SensorDTO } from '../types/models';

@Component({
  selector: 'app-sensors',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './sensors.component.html',
  styleUrl: './sensors.component.scss',
})
export class SensorsComponent implements OnInit {
  sensors: SensorDTO[] = [];
  isLoading = false;
  error = '';

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadSensors();
  }

  loadSensors(): void {
    this.isLoading = true;
    this.error = '';
    this.apiService.getSensors().subscribe({
      next: (data) => {
        this.sensors = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Ошибка при загрузке сенсоров';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  create(): void {
    this.router.navigate(['/sensors/create']);
  }

  edit(id: number): void {
    this.router.navigate(['/sensors', id]);
  }

  deleteSensor(id: number): void {
    if (confirm('Вы уверены, что хотите удалить этот сенсор?')) {
      this.apiService.deleteSensor(id).subscribe({
        next: () => this.loadSensors(),
        error: (err) => {
          alert('Ошибка при удалении сенсора');
          console.error(err);
        },
      });
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('ru-RU');
  }
}