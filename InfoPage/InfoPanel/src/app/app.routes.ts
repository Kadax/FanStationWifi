import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Информационная панель',
    loadComponent: () =>
      import('./features/dashboard/dashboard').then((module) => module.Dashboard),
  },
  { path: '**', redirectTo: '' },
];
