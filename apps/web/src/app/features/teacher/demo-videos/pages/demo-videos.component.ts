import { Component } from '@angular/core';
import { TeachingLibraryComponent } from '../../teaching-library.component';

@Component({
  selector: 'ur-teacher-demo-videos',
  imports: [TeachingLibraryComponent],
  template: '<ur-teaching-library kind="demo-videos" />',
})
export class DemoVideosPageComponent {}
