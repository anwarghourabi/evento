import { Component, Inject, PLATFORM_ID, OnInit, OnDestroy } from '@angular/core';
import { isPlatformBrowser, CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.css']
})
export class NavbarComponent implements OnInit, OnDestroy {
  navOpen = false;
  showUserChoice = false;
  isSticky = false;
  isHidden = false;
  private lastScrollTop = 0;
  private scrollHandler!: () => void;

  constructor(
    public auth: AuthService,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.scrollHandler = this.onScroll.bind(this);
      window.addEventListener('scroll', this.scrollHandler, { passive: true });
    }
  }

  ngOnDestroy(): void {
    if (isPlatformBrowser(this.platformId) && this.scrollHandler) {
      window.removeEventListener('scroll', this.scrollHandler);
    }
  }

  onScroll(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const st = window.pageYOffset || document.documentElement.scrollTop;
    this.isSticky = st > 80;
    this.isHidden = st > this.lastScrollTop && st > 120;
    this.lastScrollTop = st <= 0 ? 0 : st;
  }

  toggleNav() {
    this.navOpen = !this.navOpen;
  }

  closeNav() {
    this.navOpen = false;
  }

  openUserPopup() {
    this.showUserChoice = true;
  }

  closeUserChoice() {
    this.showUserChoice = false;
  }

  goToSignupUser() {
    this.closeUserChoice();
    this.router.navigate(['/signupuser']);
  }

  goToSignupOrganizer() {
    this.closeUserChoice();
    this.router.navigate(['/signup']);
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
