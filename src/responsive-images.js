// Only bundled concept images have generated variants. Preserve external admin photos.
export function localImageProps(url,sizes){
 const match=/^\/products\/(?:gallery\/)?(SV-(?:00[1-9]|01[0-9]|020|AG-00[12]|DB-001|RW-001)(?:-(?:angle|lifestyle|detail))?)\.webp$/.exec(url||'');
 if(!match)return {};
 const base='/products/responsive/'+match[1];
 return {srcSet:base+'-240.webp 240w, '+base+'-480.webp 480w',sizes};
}
