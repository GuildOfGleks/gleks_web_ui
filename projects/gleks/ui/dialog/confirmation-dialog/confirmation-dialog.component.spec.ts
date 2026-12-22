import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DIALOG_DATA, DIALOG_REF } from '../dialog.tokens';
import { GogConfirmationDialogComponent } from './confirmation-dialog.component';

describe('GogConfirmationDialogComponent', () => {
  let component: GogConfirmationDialogComponent;
  let fixture: ComponentFixture<GogConfirmationDialogComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogConfirmationDialogComponent],
      providers: [
        {
          provide: DIALOG_DATA,
          useValue: {
            title: 'Delete item',
            description: 'This cannot be undone.',
            confirmText: 'Delete',
            cancelText: 'Cancel',
          },
        },
        {
          provide: DIALOG_REF,
          useValue: {
            close: () => undefined,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GogConfirmationDialogComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
