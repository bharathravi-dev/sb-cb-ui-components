import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing'
import { RouterTestingModule } from '@angular/router/testing'
import { TranslateModule } from '@ngx-translate/core'
import { NoopAnimationsModule } from '@angular/platform-browser/animations'
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog'
import { MatSnackBarRef, MAT_SNACK_BAR_DATA } from '@angular/material/snack-bar'
import { DatePipe } from '@angular/common'
import { NO_ERRORS_SCHEMA } from '@angular/core'
import { DomainConfService, PipePublicURLModule } from '@sunbird-cb/utils-v2'
import { WidgetContentLibService } from '../../../_services/widget-content-lib.service'

import { CardProgressPortraitLibComponent } from './card-progress-portrait-lib.component';

describe('CardProgressPortraitLibComponent', () => {
  let component: CardProgressPortraitLibComponent;
  let fixture: ComponentFixture<CardProgressPortraitLibComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      declarations: [ CardProgressPortraitLibComponent ],
      imports: [ HttpClientTestingModule, RouterTestingModule, TranslateModule.forRoot(), NoopAnimationsModule, PipePublicURLModule ],
      providers: [
        DatePipe,
        { provide: 'environment', useValue: {} },
        { provide: MatDialogRef, useValue: {} },
        { provide: MAT_DIALOG_DATA, useValue: {} },
        { provide: MatSnackBarRef, useValue: {} },
        { provide: MAT_SNACK_BAR_DATA, useValue: {} },
      ],
      schemas: [ NO_ERRORS_SCHEMA ],
    })
    .compileComponents();
  }));

  beforeEach(() => {
    fixture = TestBed.createComponent(CardProgressPortraitLibComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('event certificate / view recording button', () => {
    const certs = [{ identifier: 'cert_1', lastIssuedOn: '2024-01-01' }]
    const query = (selector: string) => fixture.nativeElement.querySelector(selector)

    const render = (content: any) => {
      jest.spyOn(TestBed.inject(DomainConfService), 'isConfigEnabled')
        .mockImplementation((_path: any, key: any) => key === 'downloadCertificate')
      component.widgetData = {
        content: { identifier: 'do_1', completionPercentage: 100, endDateTimeInEpoch: Date.now() - 1000, ...content },
      } as any
      fixture.detectChanges()
    }

    it('event with certificateRequired Yes and issued certificates shows enabled certificate button', () => {
      render({ category: 'Event', certificateRequired: 'Yes', issuedCertificates: certs })
      expect(component.showViewRecording).toBe(false)
      expect(query('.view-recording-btn')).toBeNull()
      const certBtn = query('.cert-btn')
      expect(certBtn).not.toBeNull()
      expect(certBtn.classList).not.toContain('disable-btn')
    })

    it('event with certificateRequired Yes and no issued certificates shows disabled certificate button', () => {
      render({ category: 'Event', certificateRequired: 'Yes', issuedCertificates: [] })
      expect(query('.view-recording-btn')).toBeNull()
      expect(query('.cert-btn').classList).toContain('disable-btn')
    })

    it.each([
      ['No', 'No'],
      ['missing', undefined],
      ['null', null],
    ])('event with certificateRequired %s shows View Recording', (_label, value) => {
      const content: any = { category: 'Event', issuedCertificates: [] }
      if (_label !== 'missing') { content.certificateRequired = value }
      render(content)
      expect(component.showViewRecording).toBe(true)
      const btn = query('.view-recording-btn')
      expect(btn).not.toBeNull()
      expect(btn.textContent).toContain('View Recording')
      expect(query('.cert-btn:not(.view-recording-btn)')).toBeNull()
    })

    it.each([[[]], [certs], [undefined]])('View Recording stays enabled regardless of issuedCertificates (%p)', issued => {
      render({ category: 'Event', certificateRequired: 'No', issuedCertificates: issued, endDateTimeInEpoch: Date.now() + 100000 })
      expect(query('.view-recording-btn').classList).not.toContain('disable-btn')
    })

    it('clicking View Recording reuses the event redirect handler and does not download certificate', () => {
      render({ category: 'Event', certificateRequired: 'No', issuedCertificates: [] })
      const redirectSpy = jest.spyOn(component, 'getRedirectUrlData').mockImplementation(() => {})
      const downloadSpy = jest.spyOn(component, 'downloadCertificate')
      query('.view-recording-btn').click()
      expect(redirectSpy).toHaveBeenCalledTimes(1)
      expect(redirectSpy).toHaveBeenCalledWith(component.widgetData.content)
      expect(downloadSpy).not.toHaveBeenCalled()
    })

    it('View Recording click emits content for navigation', () => {
      render({ category: 'Event', certificateRequired: 'No', issuedCertificates: [] })
      jest.spyOn(TestBed.inject(WidgetContentLibService), 'changeTelemetryData').mockImplementation(() => {})
      const emitSpy = jest.spyOn(component.contentData, 'emit')
      query('.view-recording-btn').click()
      expect(emitSpy).toHaveBeenCalledWith(component.widgetData.content)
    })

    it.each([
      ['completionStatus 2', { completionStatus: 2, issuedCertificates: certs }],
      ['an issued certificate only', { completionStatus: 1, issuedCertificates: certs }],
    ])('event below 100%% with %s shows certificate instead of resume', (_label, content) => {
      render({ category: 'Event', cType: 'event', certificateRequired: 'Yes', active: true, completionPercentage: 63, ...content })
      expect(query('.progress-block')).toBeNull()
      expect(query('.resume-btn:not(.cert-btn)')).toBeNull()
      expect(query('.cert-btn').classList).not.toContain('disable-btn')
    })

    it.each([
      ['in-progress event', { category: 'Event', cType: 'event', completionStatus: 1, issuedCertificates: [] }],
      ['course below 100%', { category: 'Course', cType: '', completionStatus: 2, issuedCertificates: certs }],
    ])('%s still shows resume', (_label, content) => {
      render({ active: true, completionPercentage: 40, ...content })
      expect(query('.resume-btn:not(.cert-btn)')).not.toBeNull()
      expect(query('.cert-btn')).toBeNull()
    })

    it.each([
      ['Course', 'No', certs],
      ['Course', undefined, []],
      ['Program', 'No', []],
    ])('non-event (%s, certificateRequired %p) keeps existing certificate button', (category, certificateRequired, issued) => {
      render({ category, certificateRequired, issuedCertificates: issued })
      expect(component.showViewRecording).toBe(false)
      expect(query('.view-recording-btn')).toBeNull()
      const certBtn = query('.cert-btn')
      expect(certBtn).not.toBeNull()
      expect(certBtn.classList.contains('disable-btn')).toBe(issued.length === 0)
    })
  })
});
