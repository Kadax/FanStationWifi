# FanStationWifi.UI

Интерфейс для управления FanStationWifi системой.

## Технологии

- Angular 22
- TypeScript
- RxJS (Observables)
- Reactive Forms
- Angular Material Icons

## Структура проекта

```
src/app/
├── api/
│   └── api.service.ts          # API клиент для работы с WebApi
├── types/
│   └── models.ts                # TypeScript модели для всех сущностей
├── edit/
│   └── edit.component.ts        # Общий компонент редактирования/создания
├── profiles/
│   ├── profiles.component.ts    # Компонент для профилей
│   ├── profiles.module.ts       # Модуль профилей
│   └── profiles.component.html  # HTML шаблон
│   └── profiles.component.scss  # SCSS стили
├── sensors/
│   ├── sensors.component.ts
│   ├── sensors.module.ts
│   ├── sensors.component.html
│   └── sensors.component.scss
├── sensortypes/
│   ├── sensortypes.component.ts
│   ├── sensortypes.module.ts
│   ├── sensortypes.component.html
│   └── sensortypes.component.scss
├── periods/
│   ├── periods.component.ts
│   ├── periods.module.ts
│   ├── periods.component.html
│   └── periods.component.scss
├── settings/
│   ├── settings.component.ts
│   ├── settings.module.ts
│   ├── settings.component.html
│   └── settings.component.scss
├── app-layout.component.ts      # Общий layout с навигацией
├── app.ts                        # Главный компонент
├── app.html                      # Шаблон главного компонента
├── app.routes.ts                 # Конфигурация роутинга
└── app.scss                      # Глобальные стили
```

## Установка зависимостей

```bash
npm install
```

## Запуск

```bash
npm start
```

Приложение будет доступно по адресу: http://localhost:4200

## API endpoint

По умолчанию приложение использует API на порту 5000:
```
http://localhost:5000/api
```

Если API работает на другом порту, измените `api.service.ts`:

```typescript
private apiUrl = 'http://your-api-url:your-port/api';
```

## Компоненты

### Профили (Profiles)
- Список профилей
- Создание профилей
- Редактирование профилей
- Удаление профилей

### Сенсоры (Sensors)
- Список сенсоров
- Создание сенсоров
- Редактирование сенсоров
- Удаление сенсоров

### Типы сенсоров (SensorTypes)
- Список типов сенсоров
- Создание типов сенсоров
- Редактирование типов сенсоров
- Удаление типов сенсоров

### Периоды (Periods)
- Список периодов (по профилю)
- Создание периодов
- Редактирование периодов
- Удаление периодов

### Настройки (Settings)
- Просмотр настроек (по профилю)
- Редактирование настроек

## Формат данных

### ProfileDTO
```typescript
{
  id: number;
  name: string;
  isActive: boolean;
  order: number;
  createAt: string;
  updateAt: string;
  settings?: SettingsDTO;
  periods?: PeriodDTO[];
}
```

### SensorDTO
```typescript
{
  id: number;
  name: string;
  isActive: boolean;
  order?: number;
  type?: SensorTypeDTO;
  typeId: number;
  source?: string;
  sensorExtID?: string;
  createAt: string;
  updateAt: string;
}
```

### SensorTypeDTO
```typescript
{
  id: number;
  name: string;
  description?: string;
  source?: string;
  createAt: string;
  updateAt: string;
  sensors?: SensorDTO[];
}
```

### PeriodDTO
```typescript
{
  id: number;
  profileId: number;
  name: string;
  maxSpeed: number;
  start: string;
  end: string;
  createAt: string;
  updateAt: string;
}
```

### SettingsDTO
```typescript
{
  id: number;
  profileId: number;
  name: string;
  givenTemperature: number;
  maxSpeed: number;
  periodUpdete: number;
  isAuto: boolean;
  minDelta?: number;
  maxDelta?: number;
  maxDeltaExternal?: number;
  minExternal?: number;
  topDelteRoom?: number;
  minRoom?: number;
  createAt: string;
  updateAt: string;
}
```

## Разработка

### Добавление новой сущности

1. Создайте директорию в `src/app/` (например, `users/`)
2. Создайте компоненты и модуль (similar to profiles/)
3. Добавьте роут в `app.routes.ts`
4. Добавьте кнопку в боковой навигации `app-layout.component.html`

## Валидация форм

Все формы используют Reactive Forms с валидацией:
- Обязательные поля отмечены как `required`
- Числовые поля имеют `min` и `max` валидацию
- Даты и время в формате ISO 8601 (`YYYY-MM-DDTHH:mm:ss`)

## Обработка ошибок

Ошибки API обрабатываются в соответствующих компонентах. При ошибке показывается alert с текстом ошибки.