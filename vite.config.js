import {defineConfig,loadEnv} from "vite";

// The initial navigation uses inline styles. Fetch the full CSS immediately,
// but let the browser paint the shortcuts while it downloads.
export function startupHtml(html,customCampaign){
 if(customCampaign)html=html.replace("<head>",'<head><meta name="custom-campaign" content="true">');
 return html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g,tag=>{
  const href=tag.match(/href="([^"]+)"/)?.[1];
  if(!href||!href.startsWith("/assets/"))return tag;
  return tag.replace('rel="stylesheet"','rel="preload" as="style" data-store-style');
 });
}
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),"VITE_");
 return {
 plugins:[{name:"storefront-startup",apply:"build",transformIndexHtml:{
  order:"post",handler:html=>startupHtml(html,env.VITE_HERO_IMAGE_URL||env.VITE_HERO_VIDEO_URL)
 }}],
 resolve:{alias:[
  {find:/^react-dom\/client$/,replacement:"preact/compat/client"},
  {find:/^react-dom$/,replacement:"preact/compat"},
  {find:/^react$/,replacement:"preact/compat"},
  {find:/^react\/jsx-runtime$/,replacement:"preact/jsx-runtime"},
  {find:/^react\/jsx-dev-runtime$/,replacement:"preact/jsx-dev-runtime"}
 ]}
 };
});
