/** Local category names only. Mandatory categories and server mappings await approved policy. */
export const documentTypes = ['Qualification Certificate', 'NIC Front', 'NIC Back', 'Facial Photograph'] as const;
export type DocumentType = (typeof documentTypes)[number];
/** The current teaching application requires these three images only. */
export const applicationDocumentTypes = ['NIC Front', 'NIC Back', 'Facial Photograph'] as const;
export const applicationImageSlots = {
  'NIC Front': 'NIC_Front',
  'NIC Back': 'NIC_Back',
  'Facial Photograph': 'Face',
} as const;
