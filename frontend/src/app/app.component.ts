import { Component, Inject, PLATFORM_ID, OnInit, OnDestroy } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router, RouterModule, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { AuthService } from './services/auth.service';
import { HttpClientModule } from '@angular/common/http';  // <-- ajouter

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, RouterModule, HttpClientModule ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  showUserChoice = false;
  navOpen = false;
  floatingMenuOpen = false;
  isSticky = false;
  isHidden = false;
  private lastScrollTop = 0;
  currentUser$: Observable<any>;

  constructor(private router: Router, @Inject(PLATFORM_ID) private platformId: Object, public auth: AuthService) {
        this.currentUser$ = this.auth.user$;

  }

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.addEventListener('scroll', this.onScroll.bind(this), { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId)) {
      window.removeEventListener('scroll', this.onScroll.bind(this));
    }
  }

  onScroll(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const st = window.pageYOffset || document.documentElement.scrollTop;
    this.isSticky = st > 80;
    this.isHidden = st > this.lastScrollTop && st > 120;
    this.lastScrollTop = st <= 0 ? 0 : st;
  }

  openUserPopup() { this.showUserChoice = true; }
  goToSignupUser() {
  this.closeUserChoice();
  this.router.navigate(['/signupuser']);
}

goToSignupOrganizer() {
  this.closeUserChoice();
  this.router.navigate(['/signup']);
}
  closeUserChoice() {
    this.showUserChoice = false;
  }
  toggleNav() { this.navOpen = !this.navOpen; }
  closeNav() { this.navOpen = false; }
  toggleFloatingMenu() { this.floatingMenuOpen = !this.floatingMenuOpen; }
}
