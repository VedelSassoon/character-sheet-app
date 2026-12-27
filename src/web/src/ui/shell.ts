export function renderShell(root: HTMLElement): void {
  const heading = document.createElement('h1');
  heading.textContent = 'Character Sheet App';
  root.replaceChildren(heading);
}
