import { Routes } from '@angular/router';
import { ProfilesComponent } from './profiles/profiles.component';
import { SensorsComponent } from './sensors/sensors.component';
import { SensorTypesComponent } from './sensortypes/sensortypes.component';
import { PeriodsComponent } from './periods/periods.component';
import { SettingsComponent } from './settings/settings.component';
import { EditComponent } from './edit/edit.component';

export const routes: Routes = [
  {
    path: 'profiles',
    children: [
      { path: '', component: ProfilesComponent },
      { path: 'create', component: EditComponent },
      { path: ':id', component: EditComponent },
    ],
  },
  {
    path: 'sensors',
    children: [
      { path: '', component: SensorsComponent },
      { path: 'create', component: EditComponent },
      { path: ':id', component: EditComponent },
    ],
  },
  {
    path: 'sensortypes',
    children: [
      { path: '', component: SensorTypesComponent },
      { path: 'create', component: EditComponent },
      { path: ':id', component: EditComponent },
    ],
  },
  {
    path: 'periods',
    children: [
      { path: '', component: PeriodsComponent },
      { path: 'create/:profileId', component: EditComponent },
      { path: 'edit/:id', component: EditComponent },
      { path: ':profileId', component: PeriodsComponent },
    ],
  },
  {
    path: 'settings',
    children: [
      { path: '', component: SettingsComponent },
      { path: 'create/:profileId', component: EditComponent },
      { path: 'edit/:profileId', component: EditComponent },
      { path: ':profileId', component: SettingsComponent },
    ],
  },
  { path: '', redirectTo: '/profiles', pathMatch: 'full' },
  { path: '**', redirectTo: '/profiles' },
];