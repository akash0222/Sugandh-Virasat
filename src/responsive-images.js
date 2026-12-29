// Only bundled concept images have generated variants. Preserve external admin photos.
export function localImageProps(url,sizes){
 const match=/^\/products\/(?:gallery\/)?(SV-(?:00[1-9]|01[0-9]|020|AG-00[12]|DB-001|RW-001)(?:-(?:angle|lifestyle|detail))?)\.webp$/.exec(url||'');
 if(!match)return {};
 const base='/products/responsive/'+match[1];
 const thumbnail=['56px','68px','(max-width: 760px) 54px, 68px'].includes(sizes)?base+'-112.webp 112w, ':'';
 return {srcSet:thumbnail+base+'-240.webp 240w, '+base+'-360.webp 360w, '+base+'-480.webp 480w',sizes};
}

// Only the main gallery viewer can request the original. Keep the rail and cards small.
// Dimensions are checked against the bundled WebPs in responsive-images.test.js.
export function viewerImageProps(url,desktop){
 const props=localImageProps(url,desktop?"min(46vw, 590px)":"min(92vw, 39svh, 440px)");
 if(!desktop||!props.srcSet)return props;
 const width=url.startsWith("/products/gallery/")?900:
  /^\/products\/SV-0(?:0[1-9]|10)\.webp$/.test(url)?768:
  ({"SV-AG-001":1254,"SV-AG-002":1199,"SV-DB-001":1122,"SV-RW-001":1199})[url.slice(10,-5)];
 if(width)props.srcSet+=", "+url+" "+width+"w";
 return props;
}
