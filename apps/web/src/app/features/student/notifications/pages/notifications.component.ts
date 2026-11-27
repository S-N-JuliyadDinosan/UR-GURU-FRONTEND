import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-student-notifications',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <ur-proto-screen-renderer screenId="HO-03"></ur-proto-screen-renderer>
  `
})
export class NotificationsPageComponent {}
