/** Local category names only. Mandatory categories and server mappings await approved policy. */
export const documentTypes = ['Qualification Certificate', 'NIC Front', 'NIC Back'] as const;
export type DocumentType = (typeof documentTypes)[number];
