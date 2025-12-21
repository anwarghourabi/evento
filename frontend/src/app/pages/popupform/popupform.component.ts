import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-popupform',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './popupform.component.html',
  styleUrl: './popupform.component.css'
})
export class PopupformComponent implements OnInit {
  @Input() mode: 'create' | 'edit' = 'create';
  @Input() eventToEdit: any = null;
  
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  eventData: any = {
    title: '',
    type: '',
    location: '',
    dateStart: '',
    timeStart: '',
    dateEnd: '',
    timeEnd: '',
    maxParticipants: null,
    description: '',
    photo: null
  };

  previewImage: string | null = null;
  currentPhotoUrl: string | null = null;

  ngOnInit() {
    // Si mode édition, remplir les champs avec les données existantes
    if (this.mode === 'edit' && this.eventToEdit) {
      this.populateFormWithEventData();
    }
  }

  populateFormWithEventData() {
    const event = this.eventToEdit;
    
    // Séparer date et heure pour date_start
    const dateStart = new Date(event.date_start);
    this.eventData.dateStart = this.formatDate(dateStart);
    this.eventData.timeStart = this.formatTime(dateStart);

    // Séparer date et heure pour date_end
    if (event.date_end) {
      const dateEnd = new Date(event.date_end);
      this.eventData.dateEnd = this.formatDate(dateEnd);
      this.eventData.timeEnd = this.formatTime(dateEnd);
    }

    // Remplir les autres champs
    this.eventData.title = event.title || '';
    this.eventData.type = event.type || '';
    this.eventData.location = event.lieu || '';
    this.eventData.maxParticipants = event.max_participants || 0;
    this.eventData.description = event.description || '';
    
    // Conserver l'URL de la photo actuelle
    if (event.photo) {
      this.currentPhotoUrl = event.photo;
      this.previewImage = event.photo;
    }
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatTime(date: Date): string {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  onPhotoSelected(event: any) {
    const file = event.target.files?.[0];
    if (file) {
      this.eventData.photo = file;
      
      // Créer une prévisualisation
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.previewImage = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  removePhoto() {
    this.eventData.photo = null;
    this.previewImage = null;
    this.currentPhotoUrl = null;
  }

  submitForm() {
    // Validation de base
    if (!this.eventData.title || !this.eventData.type || !this.eventData.location) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    if (!this.eventData.dateStart || !this.eventData.timeStart || 
        !this.eventData.dateEnd || !this.eventData.timeEnd) {
      alert('Veuillez remplir les dates et heures de début et de fin');
      return;
    }

    // Combiner date et heure pour créer des datetime ISO
    const dateTimeStart = this.combineDateAndTime(
      this.eventData.dateStart, 
      this.eventData.timeStart
    );
    const dateTimeEnd = this.combineDateAndTime(
      this.eventData.dateEnd, 
      this.eventData.timeEnd
    );

    // Validation : date de fin doit être après date de début
    if (dateTimeEnd <= dateTimeStart) {
      alert('La date/heure de fin doit être après la date/heure de début');
      return;
    }

    // Préparer les données à envoyer
    const formData = {
      ...this.eventData,
      date_start: dateTimeStart.toISOString(),
      date_end: dateTimeEnd.toISOString(),
      max_participants: this.eventData.maxParticipants || 0,
      // Si en mode édition et pas de nouvelle photo, on garde l'ancienne
      keepCurrentPhoto: this.mode === 'edit' && !this.eventData.photo && this.currentPhotoUrl
    };

    // Supprimer les champs temporaires
    delete formData.dateStart;
    delete formData.timeStart;
    delete formData.dateEnd;
    delete formData.timeEnd;
    delete formData.maxParticipants;

    // Émettre les données au parent
    this.save.emit(formData);
  }

  private combineDateAndTime(date: string, time: string): Date {
    return new Date(`${date}T${time}:00`);
  }

  closePopup() {
    this.close.emit();
  }

  getTitle(): string {
    return this.mode === 'edit' ? 'Modifier l\'événement' : 'Créer un événement';
  }

  getSubmitButtonText(): string {
    return this.mode === 'edit' ? 'Enregistrer les modifications' : 'Créer l\'événement';
  }
}