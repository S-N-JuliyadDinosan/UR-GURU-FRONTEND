import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ProtoScreenRendererComponent } from '../../shared/proto-screen-renderer.component';

@Component({
  selector: 'ur-student-demo-videos',
  standalone: true,
  imports: [CommonModule, ProtoScreenRendererComponent],
  template: `
    <ur-proto-screen-renderer screenId="TR-01"></ur-proto-screen-renderer>
  `
})
export class DemoVideosPageComponent {}
