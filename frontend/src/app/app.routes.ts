import { Routes } from '@angular/router';

export const routes: Routes = [
  {path: '', loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent)},
  {path: 'signup', loadComponent: () => import('./pages/signup-login/signup-login.component').then(m => m.SignupLoginComponent)},
  {path: 'signupuser', loadComponent: () => import('./pages/signup-login-user/signup-login-user.component').then(m => m.SignupLoginUserComponent)},
  {path: 'organizerevents', loadComponent: () => import('./pages/organizer/organizer.component').then(m => m.OrganizerComponent)}
];
