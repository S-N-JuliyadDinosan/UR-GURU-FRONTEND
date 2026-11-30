import { Component } from '@angular/core';
import { TeachingLibraryComponent } from '../../teaching-library.component';

@Component({
  selector: 'ur-teacher-explanation-videos',
  imports: [TeachingLibraryComponent],
  template: '<ur-teaching-library kind="explanation-videos" />',
})
export class ExplanationVideosPageComponent {}
