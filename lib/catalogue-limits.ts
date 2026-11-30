/** Manufacturer catalogue PDF limit, shared by the admin form and upload API.
 *  Keep this in step with the private `brand-catalogues` bucket's 50 MB ceiling. */
export const MAX_CATALOGUE_PDF_BYTES = 50 * 1024 * 1024;
export const MAX_CATALOGUE_PDF_LABEL = "50 MB";
