import { Component } from '@angular/core';
import { TeacherDiscoveryComponent } from './teacher-discovery.component';

@Component({
  selector: 'ur-student-teachers',
  imports: [TeacherDiscoveryComponent],
  template: '<ur-teacher-discovery />',
})
export class TeachersPageComponent {}
