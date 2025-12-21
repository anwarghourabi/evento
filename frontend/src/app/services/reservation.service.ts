// reservation.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth.service';

export interface EventDetails {
  id: number;
  title: string;
  type: string;
  type_display: string;
  date_start: string;
  date_end?: string;
  lieu: string;
  organizer_name: string;
}

export interface Reservation {
  id: number;
  participant: number;
  participant_name: string;
  event: number;
  event_title: string;
  event_date: string;
  event_details: EventDetails;
  status: 'pending' | 'confirmed' | 'cancelled';
  date_particip: string;
}

export interface ReservationResponse {
  message: string;
  reservation: Reservation;
}

@Injectable({
  providedIn: 'root'
})
export class ReservationService {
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
   * Réserver une place à un événement
   */
  reserveEvent(eventId: number): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(
      `${this.apiUrl}/events/${eventId}/reserve/`,
      {},
      { headers: this.getHeaders() }
    );
  }

  /**
   * Annuler une réservation
   */
  cancelReservation(eventId: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/events/${eventId}/cancel-reservation/`,
      { headers: this.getHeaders() }
    );
  }

  /**
   * Vérifier si l'utilisateur est réservé à un événement
   */
  isReserved(eventId: number): Observable<{ is_reserved: boolean; event_id: number }> {
    return this.http.get<{ is_reserved: boolean; event_id: number }>(
      `${this.apiUrl}/events/${eventId}/is-reserved/`,
      { headers: this.getHeaders() }
    );
  }

  /**
   * Récupérer toutes les réservations de l'utilisateur
   */
  getMyReservations(): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(
      `${this.apiUrl}/my-reservations/`,
      { headers: this.getHeaders() }
    );
  }

  /**
   * Récupérer le détail d'une réservation
   */
  getReservationDetail(reservationId: number): Observable<Reservation> {
    return this.http.get<Reservation>(
      `${this.apiUrl}/reservations/${reservationId}/`,
      { headers: this.getHeaders() }
    );
  }

  /**
   * Récupérer les réservations d'un événement (organisateur)
   */
  getEventReservations(eventId: number): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(
      `${this.apiUrl}/events/${eventId}/reservations/`,
      { headers: this.getHeaders() }
    );
  }
}