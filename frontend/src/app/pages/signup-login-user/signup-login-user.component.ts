import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-signup-login-user',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './signup-login-user.component.html',
  styleUrl: './signup-login-user.component.css',
  encapsulation: ViewEncapsulation.None
  
})
export class SignupLoginUserComponent implements OnInit {
  showVerification = false;
  verificationCode: string = "";
  
  signupData = {
    firstname: '',
    lastname: '',
    email: '',
    phone_number: '',
    password: '',
    confirmPassword: ''
  };

  loginData = {
    email: '',
    password: ''
  };

  message = '';
  error = '';

  constructor(private authService: AuthService,private router: Router) {}
  
  ngOnInit(): void {
    const container = document.getElementById('container');
    const registerBtn = document.getElementById('register');
    const loginBtn = document.getElementById('login');

    registerBtn?.addEventListener('click', () => {
      container?.classList.add('active');
    });

    loginBtn?.addEventListener('click', () => {
      container?.classList.remove('active');
    });
  }
 // ==============================
  //     SIGNUP USER
  // ==============================
  onSignup() {
    this.error = '';
    this.message = '';

    if (this.signupData.password !== this.signupData.confirmPassword) {
      this.error = 'Les mots de passe ne correspondent pas.';
      return;
    }

    const payload = {
      firstname: this.signupData.firstname,
      lastname: this.signupData.lastname,
      email: this.signupData.email,
      phone_number: this.signupData.phone_number,
      password: this.signupData.password
    };

    this.authService.signupUser(payload).subscribe({
      next: () => {
        this.message = "Un email de vérification vient d’être envoyé 📩.";
        this.showVerification = true;  //  🔥 AFFICHER LE FORMULAIRE DE CODE
      },
      error: (err) =>
        this.error = err.error?.error || "Erreur lors de l’inscription."
    });
  }


  verifyCode() {
    this.error = '';
    this.message = '';

    const payload = {
      email: this.signupData.email,       
      code: this.verificationCode         
    };

    this.authService.verifyEmail(payload).subscribe({
      next: () => {
        this.message = "Compte activé avec succès ✔";
      },
      error: (err) => {
        this.error = err.error?.error || "Code incorrect ❌";
      }
    });
  }

  // ==============================
  //     LOGIN
  // ==============================
  onLogin() {
    this.error = '';
    this.message = '';

    this.authService.login(this.loginData).subscribe({
      next: (res) => {
        localStorage.setItem("access", res.access);
        localStorage.setItem("refresh", res.refresh);
        this.message = "Connexion réussie 🎉";
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.error = err.error?.non_field_errors?.[0] || "Email ou mot de passe incorrect.";
      }
    });
  }

}

