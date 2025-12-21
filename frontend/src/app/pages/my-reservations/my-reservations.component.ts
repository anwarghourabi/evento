// my-reservations.component.ts

import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReservationService, Reservation } from '../../services/reservation.service';

@Component({
  selector: 'app-my-reservations',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-reservations.component.html',
  styleUrl: './my-reservations.component.css'
})
export class MyReservationsComponent implements OnInit {

  reservations = signal<Reservation[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  notifications = signal<{ message: string; type: string }[]>([]);

  constructor(private reservationService: ReservationService) {}

  ngOnInit() {
    this.loadReservations();
  }

  loadReservations() {
    this.loading.set(true);
    this.error.set(null);

    this.reservationService.getMyReservations().subscribe({
      next: (data) => {
        console.log('Réservations chargées:', data);
        this.reservations.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur lors du chargement des réservations:', err);
        this.error.set('Impossible de charger vos réservations.');
        this.loading.set(false);
      }
    });
  }

  cancelReservation(eventId: number, index: number) {
    if (!confirm('Êtes-vous sûr de vouloir annuler cette réservation ?')) {
      return;
    }

    this.reservationService.cancelReservation(eventId).subscribe({
      next: () => {
        const updated = [...this.reservations()];
        updated.splice(index, 1);
        this.reservations.set(updated);
        this.notify('Réservation annulée avec succès.', 'success');
      },
      error: (err) => {
        console.error('Erreur lors de l\'annulation:', err);
        const errorMessage = err.error?.message || 'Erreur lors de l\'annulation.';
        this.notify(errorMessage, 'error');
      }
    });
  }

  notify(message: string, type: string) {
    const notif = { message, type };
    this.notifications.update(n => [...n, notif]);

    setTimeout(() => {
      this.notifications.update(n => n.filter(e => e !== notif));
    }, 3500);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}