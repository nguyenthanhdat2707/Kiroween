// Task 6.7 — entry point: mount the shell on #app. No device access here (R12.2).
import { createApp } from './app.ts';

const root = document.getElementById('app');
if (root !== null) createApp(root);
