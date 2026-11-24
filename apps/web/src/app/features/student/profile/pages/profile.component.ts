import { Component } from '@angular/core';
import { FeaturePageComponent } from '@ur/ui/components/feature-page.component';
@Component({selector:'ur-student-profile',imports:[FeaturePageComponent],template:`<ur-feature-page title="Profile" owner="DEV 3" release="R0" requirement="BR-01" description="Manage own profile and account." />`})
export class ProfilePageComponent {}
