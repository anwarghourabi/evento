import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Inject, PLATFORM_ID } from '@angular/core';
import { PopupformComponent } from '../popupform/popupform.component';
import { EventService } from '../../services/event.service';
import { ChangeDetectorRef } from '@angular/core';

interface Slide {
  id?: number;
  image: string;
  icon: string;
  title: string;
  subtitle: string;
  type?: string;
  date?: string;
  lieu?: string;
}

@Component({
  selector: 'app-organizer',
  standalone: true,
  imports: [CommonModule, PopupformComponent],
  templateUrl: './organizer.component.html',
  styleUrl: './organizer.component.css'
})
export class OrganizerComponent implements OnInit, OnDestroy {

  // NAVIGATION
  navOpen = false;

  // POPUP
  showPopup = false;
  showUserChoice = false;
  popupMode: 'create' | 'edit' = 'create';
  selectedEvent: any = null;

  // DELETE CONFIRMATION
  showDeleteConfirm = false;
  eventToDelete: any = null;

  // LOADING
  isCreatingEvent = false;

  // STICKY HEADER
  isSticky = false;
  isHidden = false;
  private lastScrollTop = 0;

  // FAQ
  faq = [
    { question: 'Comment ajouter un événement ?', answer: 'Cliquez sur "Créer un événement" et remplissez le formulaire avec les informations de votre événement.', open: false },
    { question: 'Quels formats de photo sont acceptés ?', answer: 'Nous acceptons les formats JPG, PNG et WebP jusqu\'à 5 Mo.', open: false },
    { question: 'Est-il possible de modifier un événement existant ?', answer: 'Oui, vous pouvez modifier vos événements à tout moment depuis votre tableau de bord.', open: false },
    { question: 'Comment gérer les inscriptions ?', answer: 'Notre plateforme vous permet de voir toutes les inscriptions et de gérer les participants facilement.', open: false },
    { question: 'Combien coûte la création d\'un événement ?', answer: 'La création d\'événements est gratuite sur notre plateforme !', open: false }
  ];

  // FLOATING MENU
  floatingMenuOpen = false;

  // AVIS
  avisList = [
    { name: 'Alexandre Dubois', text: 'Une plateforme incroyable pour organiser mes événements professionnels !' },
    { name: 'Sophie Bernard', text: "J'ai pu gérer tous les aspects de mon séminaire en quelques clics." },
    { name: 'Mehdi Khan', text: "La meilleure solution pour créer et promouvoir mes ateliers." },
    { name: 'Chloé Petit', text: "Une interface intuitive et des fonctionnalités complètes." },
    { name: 'Lucas Moreau', text: "Grâce à cet outil, mes événements ont doublé en participation." },
    { name: 'Camille Lefevre', text: "La gestion des inscriptions n'a jamais été aussi simple !" }
  ];

  // SLIDER
  slides: Slide[] = [];
  currentIndex = 0;
  intervalId: any;
  isLoadingEvents = false;

  // API URL de base
  private apiBaseUrl = 'http://localhost:8000';

  // SCROLL HANDLER
  private onScrollHandler = this.onScroll.bind(this);

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private eventService: EventService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('scroll', this.onScrollHandler, { passive: true });
    }
    
    // Charger les événements au démarrage
    this.loadOrganizerEvents();
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('scroll', this.onScrollHandler);
    }
    this.stopAutoSlide();
  }

  onScroll(): void {
    const st = window.pageYOffset || document.documentElement.scrollTop;
    this.isSticky = st > 80;
    this.isHidden = st > this.lastScrollTop && st > 120;
    this.lastScrollTop = st <= 0 ? 0 : st;
  }

  // ============================================
  // NAVIGATION
  // ============================================
  toggleNav() { 
    this.navOpen = !this.navOpen; 
  }
  
  closeNav() { 
    this.navOpen = false; 
  }

  // ============================================
  // POPUP MANAGEMENT
  // ============================================
  openForm() { 
    this.popupMode = 'create';
    this.selectedEvent = null;
    this.showPopup = true; 
  }
  
  openEditPopup(event: Slide) {
    console.log('📝 Ouverture en mode édition:', event);
    this.popupMode = 'edit';
    this.selectedEvent = event;
    this.showPopup = true;
  }
  
  closeForm() { 
    this.showPopup = false;
    this.selectedEvent = null;
  }
  
  openUserPopup() { 
    this.showUserChoice = true; 
  }
  
  closeUserChoice() { 
    this.showUserChoice = false; 
  }

  // ============================================
  // FAQ
  // ============================================
  toggleFAQ(index: number) { 
    this.faq[index].open = !this.faq[index].open; 
  }

  // ============================================
  // FLOATING MENU
  // ============================================
  toggleFloatingMenu() { 
    this.floatingMenuOpen = !this.floatingMenuOpen; 
  }

  // ============================================
  // SLIDER METHODS
  // ============================================
  setActive(index: number) {
    this.currentIndex = index;
    // Redémarrer l'auto-slide
    this.stopAutoSlide();
    this.startAutoSlide();
  }

  startAutoSlide() {
    if (this.slides.length > 1) {
      this.intervalId = setInterval(() => {
        this.currentIndex = (this.currentIndex + 1) % this.slides.length;
      }, 4000); // 4 secondes
    }
  }

  stopAutoSlide() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // ============================================
  // LOAD EVENTS
  // ============================================
  loadOrganizerEvents() {
    this.isLoadingEvents = true;

    this.eventService.getOrganizerEvents().subscribe({
      next: (events) => {
        console.log('✅ Événements chargés:', events);

        // Convertir les événements en slides
        this.slides = events.map(event => {
          let imageUrl = '';

          if (event.photo) {
            // Construire l'URL complète de l'image
            imageUrl = event.photo.startsWith('http')
              ? event.photo
              : `${this.apiBaseUrl}${event.photo.startsWith('/') ? '' : '/'}${event.photo}`;
          }

          console.log('📸 Image URL pour', event.title, ':', imageUrl);

          return {
            id: event.id,
            image: imageUrl,
            icon: this.getIconByType(event.type),
            title: event.title,
            subtitle: event.type_display || this.capitalizeFirstLetter(event.type),
            type: event.type,
            date: event.date_start,
            lieu: event.lieu
          };
        });

        this.isLoadingEvents = false;

        // Démarrer l'auto-slide si des événements existent
        if (this.slides.length > 0) {
          this.startAutoSlide();
        }
      },
      error: (error) => {
        console.error('❌ Erreur chargement événements:', error);
        this.slides = [];
        this.isLoadingEvents = false;
      }
    });
  }

  // ============================================
  // CREATE EVENT
  // ============================================
  onSaveEvent(eventData: any) {
    console.log('📤 Création de l\'événement:', eventData);
    
    this.isCreatingEvent = true;

    // Créer FormData pour envoyer les données
    const formData = new FormData();
    formData.append('title', eventData.title);
    formData.append('type', eventData.type);
    formData.append('lieu', eventData.location);
    formData.append('date_start', eventData.date_start);
    formData.append('date_end', eventData.date_end);
    formData.append('max_participants', eventData.max_participants.toString());
    formData.append('description', eventData.description || '');
    
    if (eventData.photo) {
      formData.append('photo', eventData.photo);
    }

    // Appeler le service de création
    this.eventService.createEvent(formData).subscribe({
      next: (response) => {
        console.log('✅ Événement créé avec succès:', response);
        
        this.isCreatingEvent = false;
        this.closeForm();
        
        if (isPlatformBrowser(this.platformId)) {
          alert('✅ Événement créé avec succès !');
        }

        // Recharger tous les événements pour avoir les données complètes
        this.loadOrganizerEvents();
      },
      error: (error) => {
        console.error('❌ Erreur lors de la création:', error);
        this.isCreatingEvent = false;
        
        let errorMessage = '❌ Erreur lors de la création de l\'événement.';
        
        if (error.error) {
          if (typeof error.error === 'string') {
            errorMessage += '\n' + error.error;
          } else if (error.error.detail) {
            errorMessage += '\n' + error.error.detail;
          } else {
            const errors = Object.keys(error.error).map(key => 
              `${key}: ${error.error[key]}`
            ).join('\n');
            errorMessage += '\n' + errors;
          }
        }
        
        alert(errorMessage);
      }
    });
  }

  // ============================================
  // UPDATE EVENT
  // ============================================
  onUpdateEvent(eventData: any) {
    console.log('📤 Mise à jour de l\'événement:', eventData);

    if (!this.selectedEvent || !this.selectedEvent.id) {
      alert('❌ Erreur: Événement non sélectionné');
      return;
    }

    this.isCreatingEvent = true;

    // Créer FormData
    const formData = new FormData();
    formData.append('title', eventData.title);
    formData.append('type', eventData.type);
    formData.append('lieu', eventData.location);
    formData.append('date_start', eventData.date_start);
    formData.append('date_end', eventData.date_end);
    formData.append('max_participants', eventData.max_participants.toString());
    formData.append('description', eventData.description || '');
    
    // Ajouter la photo seulement si une nouvelle a été sélectionnée
    if (eventData.photo) {
      formData.append('photo', eventData.photo);
    }

    // Appeler le service de mise à jour
    this.eventService.updateEvent(this.selectedEvent.id, formData).subscribe({
      next: (response) => {
        console.log('✅ Événement mis à jour avec succès:', response);
        
        this.isCreatingEvent = false;
        this.closeForm();
        
        if (isPlatformBrowser(this.platformId)) {
          alert('✅ Événement mis à jour avec succès !');
        }

        // Recharger tous les événements
        this.loadOrganizerEvents();
      },
      error: (error) => {
        console.error('❌ Erreur lors de la mise à jour:', error);
        this.isCreatingEvent = false;
        
        let errorMessage = '❌ Erreur lors de la mise à jour de l\'événement.';
        
        if (error.error) {
          if (typeof error.error === 'string') {
            errorMessage += '\n' + error.error;
          } else if (error.error.detail) {
            errorMessage += '\n' + error.error.detail;
          }
        }
        
        alert(errorMessage);
      }
    });
  }

  // ============================================
  // DELETE EVENT
  // ============================================
  confirmDelete(event: Slide) {
    console.log('🗑️ Demande de suppression:', event);
    this.eventToDelete = event;
    this.showDeleteConfirm = true;
  }

  cancelDelete() {
    this.showDeleteConfirm = false;
    this.eventToDelete = null;
  }

  deleteEvent() {
    if (!this.eventToDelete || !this.eventToDelete.id) {
      alert('❌ Erreur: Événement non sélectionné');
      return;
    }

    console.log('🗑️ Suppression de l\'événement:', this.eventToDelete.id);

    this.eventService.deleteEvent(this.eventToDelete.id).subscribe({
      next: () => {
        console.log('✅ Événement supprimé avec succès');
        
        this.showDeleteConfirm = false;
        this.eventToDelete = null;
        
        if (isPlatformBrowser(this.platformId)) {
          alert('✅ Événement supprimé avec succès !');
        }

        // Recharger tous les événements
        this.loadOrganizerEvents();
      },
      error: (error) => {
        console.error('❌ Erreur lors de la suppression:', error);
        
        this.showDeleteConfirm = false;
        
        let errorMessage = '❌ Erreur lors de la suppression de l\'événement.';
        
        if (error.error) {
          if (typeof error.error === 'string') {
            errorMessage += '\n' + error.error;
          } else if (error.error.detail) {
            errorMessage += '\n' + error.error.detail;
          }
        }
        
        alert(errorMessage);
      }
    });
  }

  // ============================================
  // HELPER METHODS
  // ============================================
  private getIconByType(type: string): string {
    const icons: { [key: string]: string } = {
      'formation': 'fas fa-graduation-cap',
      'atelier': 'fas fa-tools',
      'club': 'fas fa-users',
      'soiree': 'fas fa-glass-cheers',
      'conference': 'fas fa-microphone',
      'seminaire': 'fas fa-chalkboard-teacher',
      'autre': 'fas fa-calendar-alt'
    };
    return icons[type] || 'fas fa-calendar-alt';
  }

  private capitalizeFirstLetter(text: string): string {
    if (!text) return '';
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }
}