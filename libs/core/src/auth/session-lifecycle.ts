import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SessionLifecycle {
  readonly ended = new Subject<void>();
}
