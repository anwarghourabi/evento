import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SignupLoginUserComponent } from './signup-login-user.component';

describe('SignupLoginUserComponent', () => {
  let component: SignupLoginUserComponent;
  let fixture: ComponentFixture<SignupLoginUserComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SignupLoginUserComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SignupLoginUserComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
