import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: '**',
    // Адрес API и период обновления приходят из config.json во время работы,
    // поэтому страницу нельзя пререндерить на этапе сборки.
    renderMode: RenderMode.Client,
  },
];
