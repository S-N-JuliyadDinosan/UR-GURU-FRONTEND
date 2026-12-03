import { Component } from '@angular/core';
import { FeaturePageComponent } from '@ur/ui/components/feature-page.component';
@Component({selector:'ur-student-payments',imports:[FeaturePageComponent],template:`<ur-feature-page title="Payments" owner="DEV 4" release="R1" requirement="BR-06" description="Checkout, verified payment status and refund requests." />`})
export class PaymentsPageComponent {}
