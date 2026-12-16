import {defineConfig} from "vite";

// Keep the JSX and hooks API shared across storefront and admin.
export default defineConfig({
 resolve:{alias:[
  {find:/^react-dom\/client$/,replacement:"preact/compat/client"},
  {find:/^react-dom$/,replacement:"preact/compat"},
  {find:/^react$/,replacement:"preact/compat"},
  {find:/^react\/jsx-runtime$/,replacement:"preact/jsx-runtime"},
  {find:/^react\/jsx-dev-runtime$/,replacement:"preact/jsx-dev-runtime"}
 ]}
});
