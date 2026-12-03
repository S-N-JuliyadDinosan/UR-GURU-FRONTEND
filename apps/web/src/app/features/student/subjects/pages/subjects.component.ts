import { Component } from '@angular/core';
import { FeaturePageComponent } from '@ur/ui/components/feature-page.component';
@Component({selector:'ur-student-subjects',imports:[FeaturePageComponent],template:`<ur-feature-page title="My subjects" owner="DEV 3" release="R0" requirement="BR-01" description="Persistent subject selection, independent of paid enrollment." />`})
export class SubjectsPageComponent {}
