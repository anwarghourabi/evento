import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { SignupLoginComponent } from './pages/signup-login/signup-login.component';
import { SignupLoginUserComponent } from './pages/signup-login-user/signup-login-user.component';
import { OrganizerComponent } from './pages/organizer/organizer.component';
import { EventsComponent } from './pages/events/events.component';
import { MyReservationsComponent } from './pages/my-reservations/my-reservations.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'signup', component: SignupLoginComponent },
  { path: 'signupuser', component: SignupLoginUserComponent },
  { path: 'organizer', component: OrganizerComponent },
  { path: 'events', component: EventsComponent },  // <--- page des événements
  { path: 'my-reservations', component: MyReservationsComponent },

];
