import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, inject } from '@angular/core';

export interface PayHereHostedFormSubmission {
  readonly checkoutUrl: string;
  readonly formFields: Readonly<Record<string, string>>;
}

export type PayHereFormSubmitHandler = (submission: PayHereHostedFormSubmission) => void;

const ALLOWED_PAYHERE_ORIGINS = new Set<string>([
  'https://sandbox.payhere.lk',
  'https://www.payhere.lk',
]);

export const PAYHERE_FORM_SUBMITTER = new InjectionToken<PayHereFormSubmitHandler>(
  'PAYHERE_FORM_SUBMITTER',
);

@Injectable({ providedIn: 'root' })
export class PayHereCheckoutService {
  private readonly doc = inject(DOCUMENT);
  private readonly customSubmitter = inject(PAYHERE_FORM_SUBMITTER, { optional: true });

  submitHostedCheckout(checkoutUrl: string, formFields: Readonly<Record<string, string>>): void {
    let parsed: URL;
    try {
      parsed = new URL(checkoutUrl);
    } catch {
      throw new Error('Invalid PayHere checkout URL.');
    }

    if (parsed.protocol !== 'https:' || !ALLOWED_PAYHERE_ORIGINS.has(parsed.origin) || parsed.pathname !== '/pay/checkout') {
      throw new Error(`Untrusted PayHere checkout destination: ${parsed.origin}${parsed.pathname}`);
    }

    if ('merchant_secret' in formFields || 'merchantSecret' in formFields) {
      throw new Error('Security violation: merchant_secret must never appear in client checkout fields.');
    }

    if (!formFields['merchant_id'] || !formFields['order_id'] || !formFields['hash'] || !formFields['amount']) {
      throw new Error('Incomplete signed PayHere checkout parameters.');
    }

    if (this.customSubmitter) {
      this.customSubmitter({ checkoutUrl, formFields });
      return;
    }

    const form = this.doc.createElement('form');
    form.method = 'POST';
    form.action = checkoutUrl;
    form.style.display = 'none';

    for (const [key, value] of Object.entries(formFields)) {
      const input = this.doc.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = value;
      form.appendChild(input);
    }

    this.doc.body.appendChild(form);
    form.submit();
  }
}
