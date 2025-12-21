import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent {
  constructor() {}

  // Vous pouvez ajouter des méthodes ici si nécessaire
  // Par exemple pour gérer la soumission de la newsletter
  
  onNewsletterSubmit(email: string): void {
    console.log('Newsletter subscription:', email);
    // Ajoutez votre logique d'inscription à la newsletter ici
  }
}
