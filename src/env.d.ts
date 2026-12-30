interface ImportMetaEnv {
  /** GA4 Measurement ID, e.g. G-ABC123XYZ9. Analytics is disabled when empty. */
  readonly PUBLIC_GA4_MEASUREMENT_ID?: string;
  /** Contact form POST endpoint (Formspree, Basin, Getform...). Falls back to email when empty. */
  readonly PUBLIC_FORM_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
