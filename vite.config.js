import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import {socialTags,defaultSiteUrl} from './shared/social.mjs';
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'');
 const site=env.SITE_URL||process.env.SITE_URL||process.env.URL||defaultSiteUrl;
 return {plugins:[react(),tailwind(),{name:'static-social-metadata',transformIndexHtml(html){return html.replace(/<!-- social:start -->[\s\S]*?<!-- social:end -->/,`<!-- social:start -->\n${socialTags(site)}\n<!-- social:end -->`)}}]};
});
