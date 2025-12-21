import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EventService, Event } from '../../services/event.service';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';


@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './events.component.html',
  styleUrl: './events.component.css'
})
export class EventsComponent implements OnInit {

  search = signal('');
  activeFilter = signal('All');
  loading = signal(true);
  error = signal<string | null>(null);
  showLoginModal = signal(false);
  selectedEventTitle = signal<string>('');

  events = signal<Event[]>([]);
  userReservations = signal<Set<number>>(new Set());
  notifications = signal<{ message: string; type: string }[]>([]);

  filteredEvents = computed(() => {
    const search = this.search().toLowerCase().trim();
    const filter = this.activeFilter();

    return this.events().filter(ev => {
      // Vérifications de sécurité pour éviter les undefined
      const title = (ev.title || '').toLowerCase();
      const type = (ev.type || '').toLowerCase();
      const typeDisplay = (ev.type_display || '').toLowerCase();
      const description = (ev.description || '').toLowerCase();

      // Si pas de recherche, matchSearch = true
      const matchSearch = !search || 
        title.includes(search) ||
        type.includes(search) ||
        typeDisplay.includes(search) ||
        description.includes(search);

      // Filtre par type
      const matchFilter =
        filter === 'All' || 
        type === filter.toLowerCase() ||
        typeDisplay === filter.toLowerCase();

      return matchSearch && matchFilter;
    });
  });

  constructor(private eventService: EventService, private authService: AuthService, private router: Router) {}

  ngOnInit() {
    this.loadEvents();
  }

  loadEvents() {
    this.loading.set(true);
    this.error.set(null);

    this.eventService.getAllEvents().subscribe({
      next: (data) => {
        this.events.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Erreur lors du chargement des événements:', err);
        this.error.set('Impossible de charger les événements. Vérifiez votre connexion.');
        this.loading.set(false);
      }
    });
  }

  toggleReservation(ev: Event) {
        // Vérifier si l'utilisateur est connecté
    if (!this.authService.isAuthenticated()) {
      this.selectedEventTitle.set(ev.title);
      this.showLoginModal.set(true);
      return;
    }
    const isReserved = this.userReservations().has(ev.id);

    if (isReserved) {
      // Annuler la réservation
      this.eventService.cancelReservation(ev.id).subscribe({
        next: () => {
          const updated = new Set(this.userReservations());
          updated.delete(ev.id);
          this.userReservations.set(updated);
          this.notify('Votre réservation a été annulée.', 'error');
          this.loadEvents(); // Recharger pour mettre à jour les places
        },
        error: (err) => {
          console.error('Erreur lors de l\'annulation:', err);
          this.notify(err.error?.message || 'Erreur lors de l\'annulation.', 'error');
        }
      });
    } else {
      // Effectuer la réservation
      if (ev.is_full) {
        return this.notify('Plus de places disponibles.', 'error');
      }

      this.eventService.reserveEvent(ev.id).subscribe({
        next: () => {
          const updated = new Set(this.userReservations());
          updated.add(ev.id);
          this.userReservations.set(updated);
          this.notify('Réservation réussie !', 'success');
          this.loadEvents(); // Recharger pour mettre à jour les places
        },
        error: (err) => {
          console.error('Erreur lors de la réservation:', err);
          const errorMessage = err.error?.message || 'Erreur lors de la réservation.';
          this.notify(errorMessage, 'error');
        }
      });
    }
  }

  isReserved(ev: Event): boolean {
    return this.userReservations().has(ev.id);
  }

  notify(message: string, type: string) {
    const notif = { message, type };
    this.notifications.update(n => [...n, notif]);

    setTimeout(() => {
      this.notifications.update(n => n.filter(e => e !== notif));
    }, 3500);
  }

  getCountdown(ev: Event): string {
    // À adapter selon votre logique métier
    // Pour le moment, on retourne vide
    return '';
  }


    closeLoginModal() {
    this.showLoginModal.set(false);
    this.selectedEventTitle.set('');
  }

  // Quand l'utilisateur clique "Se connecter"
  goToLogin() {
    this.closeLoginModal();  // Ferme le modal
    this.router.navigate(['/signupuser']);  // Puis navigue
  }
    // Quand l'utilisateur clique "Créer un compte"
  goToSignup() {
    this.closeLoginModal();  // Ferme le modal
    this.router.navigate(['/signupuser']);  // Puis navigue
  }
}