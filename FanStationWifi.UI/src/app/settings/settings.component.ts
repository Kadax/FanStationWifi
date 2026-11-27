import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { ApiService } from '../api/api.service';
import { MaterialModule } from '../material.module';
import { SettingsDTO } from '../types/models';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
})
export class SettingsComponent implements OnInit {
  settings?: SettingsDTO;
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
      this.loadSettings();
    }
  }

  loadSettings(): void {
    if (!this.profileId) return;

    this.isLoading = true;
    this.error = '';
    this.apiService.getSettings(this.profileId).subscribe({
      next: (data) => {
        this.settings = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Настройки не найдены';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  edit(): void {
    if (this.profileId) {
      this.router.navigate(['/settings/edit', this.profileId]);
    }
  }

  create(): void {
    if (this.profileId) {
      this.router.navigate(['/settings/create', this.profileId]);
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('ru-RU');
  }
}