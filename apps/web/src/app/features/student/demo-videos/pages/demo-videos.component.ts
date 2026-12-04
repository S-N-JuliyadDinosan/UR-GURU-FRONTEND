import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';
import { sampleTeacherMarkup } from '../../teachers/sample-teacher-profile';

@Component({
  selector: 'ur-student-demo-videos',
  standalone: true,
  imports: [ProtoScreenRendererComponent],
  template: `
    <ur-proto-screen-renderer screenId="TR-01" [customHtml]="previewHtml()"></ur-proto-screen-renderer>
  `
})
export class DemoVideosPageComponent {
  readonly previewHtml = toSignal(inject(ActivatedRoute).queryParamMap.pipe(
    map(params => sampleTeacherMarkup('TR-01', params.get('sampleTeacher'))),
  ), { requireSync: true });
}
