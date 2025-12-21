import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, tap, Observable } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';

export interface Role {
  id?: number;
  name: string;
}

export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  roles: Role[] | string[];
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

  private userSubject = new BehaviorSubject<User | null>(null);
  user$ = this.userSubject.asObservable();

  private isBrowser: boolean;

  constructor(
    private http: HttpClient,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
    this.restoreUser();
  }

  /* =========================
      AUTH ACTIONS
  ========================= */

  signupOrganizer(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup/organizer/`, data);
  }

  signupUser(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/signup/user/`, data);
  }

  verifyEmail(data: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/verify-email/`, data);
  }

  login(data: any): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login/`, data)
      .pipe(
        tap(res => {
          if (this.isBrowser) {
            localStorage.setItem('access_token', res.access);
            localStorage.setItem('refresh_token', res.refresh);
            localStorage.setItem('user', JSON.stringify(res.user));
          }
          this.userSubject.next(res.user);
        })
      );
  }

  logout(): void {
    if (this.isBrowser) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
    this.userSubject.next(null);
  }

  /* =========================
      USER / ROLE HELPERS
  ========================= */

  private restoreUser(): void {
    if (!this.isBrowser) return;

    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user: User = JSON.parse(userStr);
      user.roles = user.roles ?? [];
      this.userSubject.next(user);
    }
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  /**
   * Vérifie si l'utilisateur a un rôle spécifique
   * Compare en minuscules pour éviter les problèmes de casse
   */
  hasRole(roleName: string, user?: User): boolean {
    const u = user ?? this.userSubject.value;
    const roles = u?.roles ?? [];
    if (roles.length === 0) return false;

    // Normaliser le nom du rôle en minuscules
    const normalizedRoleName = roleName.toLowerCase();

    if (typeof roles[0] === 'string') {
      return (roles as string[])
        .map(r => r.toLowerCase())
        .includes(normalizedRoleName);
    }
    
    return (roles as Role[])
      .some(r => r.name.toLowerCase() === normalizedRoleName);
  }

  /**
   * Vérifie si l'utilisateur est un organisateur
   */
  isOrganizer(user?: User): boolean {
    return this.hasRole('organizer', user);
  }

  /**
   * Vérifie si l'utilisateur a le rôle "user"
   */
  isUser(user?: User): boolean {
    return this.hasRole('user', user);
  }

  /**
   * Vérifie si l'utilisateur est UNIQUEMENT un user (pas organisateur)
   */
  isOnlyUser(user?: User): boolean {
    return this.isUser(user) && !this.isOrganizer(user);
  }

  /* =========================
      TOKEN HELPERS
  ========================= */

  getToken(): string | null {
    if (this.isBrowser) return localStorage.getItem('access_token');
    return null;
  }

  setToken(token: string): void {
    if (this.isBrowser) localStorage.setItem('access_token', token);
  }

    /**
   * Vérifier si l'utilisateur est authentifié
   */
  isAuthenticated(): boolean {
    const token = this.getToken();
    return !!token; // Retourne true si le token existe, false sinon
  }
}