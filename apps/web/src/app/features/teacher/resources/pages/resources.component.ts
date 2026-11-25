import { Component } from '@angular/core';
import { TeachingLibraryComponent } from '../../teaching-library.component';

@Component({
  selector: 'ur-teacher-resources',
  imports: [TeachingLibraryComponent],
  template: '<ur-teaching-library kind="resources" />',
})
export class ResourcesPageComponent {}
