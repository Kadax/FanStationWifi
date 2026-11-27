import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from '../api/api.service';
import { MaterialModule } from '../material.module';
import { PeriodDTO } from '../types/models';

@Component({
  selector: 'app-periods',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './periods.component.html',
  styleUrl: './periods.component.scss',
})
export class PeriodsComponent implements OnInit {
  periods: PeriodDTO[] = [];
  profileId?: number;
  isLoading = false;
  error = '';

  constructor(
    private apiService: ApiService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('profileId');
    if (param) {
      this.profileId = Number(param);
      this.loadPeriods();
    }
  }

  loadPeriods(): void {
    if (!this.profileId) return;

    this.isLoading = true;
    this.error = '';
    this.apiService.getPeriods(this.profileId).subscribe({
      next: (data) => {
        this.periods = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Ошибка при загрузке периодов';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  create(): void {
    if (this.profileId) {
      this.router.navigate(['/periods/create', this.profileId]);
    }
  }

  edit(id: number): void {
    this.router.navigate(['/periods/edit', id]);
  }

  deletePeriod(id: number): void {
    if (confirm('Вы уверены, что хотите удалить этот период?')) {
      this.apiService.deletePeriod(id).subscribe({
        next: () => this.loadPeriods(),
        error: (err) => {
          alert('Ошибка при удалении периода');
          console.error(err);
        },
      });
    }
  }

  formatTime(timeStr: string): string {
    if (!timeStr) return '';
    const parts = timeStr.split(':');
    return `${parseInt(parts[0], 10).toString().padStart(2, '0')}:${parts[1]}`;
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('ru-RU');
  }
}