import './styles/global.css';
import './styles/paper.css';
import { mount } from 'svelte';
import App from './ui/App.svelte';
import { registerSW } from 'virtual:pwa-register';

const el = document.getElementById('app')!;
const app = mount(App, { target: el });

registerSW({ immediate: true });

if (import.meta.env.DEV) {
  import('./dev').then((m) => m.installDevHelpers());
}

export default app;
