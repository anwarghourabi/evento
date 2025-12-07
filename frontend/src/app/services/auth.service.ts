import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap, Observable } from 'rxjs';

export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  roles: string[];
}

interface LoginResponse {
  access: string;
  refresh: string;
  user: User;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private apiUrl = 'http://localhost:8000/api/auth';

  // stocke l'utilisateur connecté
  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();

  constructor(private http: HttpClient) {
    // si utilisateur déjà connecté (localStorage)
    const user = localStorage.getItem('user');
    if (user) this.userSubject.next(JSON.parse(user));
  }

  signupOrganizer(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup/organizer/`, data);
  }

  signupUser(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup/user/`, data);
  }

  login(data: any): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login/`, data)
      .pipe(
        tap(res => {
          // stocker tokens et utilisateur
          localStorage.setItem('access_token', res.access);
          localStorage.setItem('refresh_token', res.refresh);
          localStorage.setItem('user', JSON.stringify(res.user));
          this.userSubject.next(res.user);
        })
      );
  }

  verifyEmail(data: any): Observable<any> {
    return this.http.post(this.apiUrl + '/verify-email/', data);
  }

    logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user');
    this.userSubject.next(null);
  }

  get currentUser(): User | null {
    return this.userSubject.value;
  }
  
}
