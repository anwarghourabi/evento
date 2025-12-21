import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface Event {
  id: number;
  title: string;
  type: string;
  type_display: string;
  description: string;
  date_start: string;
  date_end: string;
  lieu: string;
  max_participants: number;
  available_places: number | null;
  is_full: boolean;
  photo: string | null;
  organizer: number;
  organizer_name: string;
  created_at: string;
  updated_at: string;
}

@Injectable({
  providedIn: 'root'
})
export class EventService {
  private apiUrl = 'http://localhost:8000/api';

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  /**
   * Récupérer les headers avec le token d'authentification
   */
  private getHeaders(): HttpHeaders {
    const token = this.authService.getToken();
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  /**
   * Créer un nouvel événement
   */
  createEvent(formData: FormData): Observable<Event> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
      // Ne pas définir 'Content-Type' pour FormData
      // Le navigateur le fera automatiquement avec le boundary
    });

    return this.http.post<Event>(`${this.apiUrl}/events/create/`, formData, { headers });
  }

  /**
   * Récupérer tous les événements (public)
   */
  getAllEvents(): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.apiUrl}/events/`);
  }

  /**
   * Récupérer les événements de l'organisateur connecté
   */
  getOrganizerEvents(): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.apiUrl}/events/my-events/`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Récupérer un événement par son ID
   */
  getEventById(id: number): Observable<Event> {
    return this.http.get<Event>(`${this.apiUrl}/events/${id}/`);
  }

  /**
   * Mettre à jour un événement
   */
  updateEvent(id: number, formData: FormData): Observable<Event> {
    const token = this.authService.getToken();
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });

    return this.http.put<Event>(`${this.apiUrl}/events/${id}/update/`, formData, { headers });
  }

  /**
   * Supprimer un événement
   */
  deleteEvent(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/events/${id}/delete/`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Réserver une place à un événement
   */
  reserveEvent(eventId: number): Observable<any> {
    return this.http.post(`${this.apiUrl}/events/${eventId}/reserve/`, {}, {
      headers: this.getHeaders()
    });
  }

  /**
   * Annuler une réservation
   */
  cancelReservation(eventId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/events/${eventId}/cancel-reservation/`, {
      headers: this.getHeaders()
    });
  }

  /**
   * Filtrer les événements par type
   */
  getEventsByType(type: string): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.apiUrl}/events/type/${type}/`);
  }

  /**
   * Rechercher des événements
   */
  searchEvents(query: string): Observable<Event[]> {
    return this.http.get<Event[]>(`${this.apiUrl}/events/search/?q=${query}`);
  }
}