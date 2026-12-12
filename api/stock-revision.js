// Require a revision from the editor and reject changes made since it opened.
// Unknown or malformed revisions are never treated as current.
export function matchesStockRevision(product,revision){
 if(!(revision===null||(typeof revision==="string"&&!Number.isNaN(Date.parse(revision))&&new Date(revision).toISOString()===revision)))return false;
 const current=product?.updatedAt instanceof Date?product.updatedAt.toISOString():(product?.updatedAt??null);
 return current===revision;
}
