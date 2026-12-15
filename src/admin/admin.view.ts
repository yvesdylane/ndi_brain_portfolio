/** Admin pages; see views/. */
export { renderLogin } from './views/auth.view.js';
export { MESSAGES } from './views/shell.js';
export * from './views/sections.view.js';
export * from './views/images.view.js';
export * from './views/clients.view.js';
import { renderChoosePassword } from './views/auth.view.js';
import { renderAccount } from './views/sections.view.js';

export function renderPassword(email: string, mustChange: boolean, error?: string): string {
  return mustChange ? renderChoosePassword(email, error) : renderAccount(email, error);
}
