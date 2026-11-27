import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ApiService } from '../api/api.service';
import { MaterialModule } from '../material.module';
import { ProfileDTO } from '../types/models';

@Component({
  selector: 'app-profiles',
  standalone: true,
  imports: [CommonModule, MaterialModule],
  templateUrl: './profiles.component.html',
  styleUrl: './profiles.component.scss',
})
export class ProfilesComponent implements OnInit {
  profiles: ProfileDTO[] = [];
  isLoading = false;
  error = '';

  constructor(
    private apiService: ApiService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadProfiles();
  }

  loadProfiles(): void {
    this.isLoading = true;
    this.error = '';
    this.apiService.getProfiles().subscribe({
      next: (data) => {
        this.profiles = data;
        this.isLoading = false;
      },
      error: (err) => {
        this.error = 'Ошибка при загрузке профилей';
        this.isLoading = false;
        console.error(err);
      },
    });
  }

  create(): void {
    this.router.navigate(['/profiles/create']);
  }

  edit(id: number): void {
    this.router.navigate(['/profiles', id]);
  }

  deleteProfile(id: number): void {
    if (confirm('Вы уверены, что хотите удалить этот профиль?')) {
      this.apiService.deleteProfile(id).subscribe({
        next: () => this.loadProfiles(),
        error: (err) => {
          alert('Ошибка при удалении профиля');
          console.error(err);
        },
      });
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('ru-RU');
  }
}