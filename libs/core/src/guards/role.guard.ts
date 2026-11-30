import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PortalRole } from '@ur/models/session';
import { SessionService } from '../auth/session.service';
export const roleGuard = (...roles: PortalRole[]): CanActivateFn => () => inject(SessionService).hasRole(roles) || inject(Router).createUrlTree(['/login']);

