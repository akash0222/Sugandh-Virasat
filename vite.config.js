import {defineConfig,loadEnv} from "vite";

// Keep the JSX and hooks API shared across storefront and admin.
export default defineConfig(({mode,command})=>{
 const env=loadEnv(mode,process.cwd(),"VITE_");
 const skipHeroHint=command==="serve"||env.VITE_HERO_IMAGE_URL||env.VITE_HERO_VIDEO_URL;
 return {
 plugins:[{name:"campaign-hint",transformIndexHtml(html){
  return skipHeroHint?html.replace("<head>",'<head><meta name="custom-campaign" content="true">'):html;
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
