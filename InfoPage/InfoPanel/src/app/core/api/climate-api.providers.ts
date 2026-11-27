import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import { CLIMATE_API } from './climate-api';
import { FanStationApi } from './fan-station-api';

/**
 * Источник данных панели — REST API FanStation.
 * Адрес сервера берётся из `config.json` (см. `AppConfigService`).
 */
export function provideClimateApi(): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: CLIMATE_API, useClass: FanStationApi }]);
}
