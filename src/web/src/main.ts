import { renderShell } from './ui/shell';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing #app element');
}
renderShell(root);
