import { html, raw, type SafeHtml } from '../../site/html.js';
import { icon } from '../../site/layout.js';
import { MAX_PASSWORD, MIN_PASSWORD } from '../admin.config.js';
import { adminDoc, brand, notice, passwordField, themeButton } from './base.js';

/**
 * Sign-in and "choose your password": a split screen in the site's style:
 * a dark brand panel with his work on the left (hidden on phones), the form
 * on the right.
 */
function authPage(title: string, form: SafeHtml): string {
  return adminDoc(
    title,
    html`<div class="auth">
  <aside class="auth-art" aria-hidden="true">
    <div class="auth-frames">
      <figure class="frame f1"><img src="/img/lens-07.jpg" alt=""></figure>
      <figure class="frame f2"><img src="/img/graphfix-banner.jpg" alt=""></figure>
      <figure class="frame f3"><img src="/img/lens-01.jpg" alt=""></figure>
      <figure class="frame f4"><img src="/img/lens-04.jpg" alt=""></figure>
    </div>
    <div class="auth-copy">
      <p class="lbl">B GRAPHFIX · Yaoundé</p>
      <p class="auth-big">I BRAND.<br>I DESIGN.<br><span>I PRINT.</span></p>
    </div>
  </aside>
  <main class="auth-main">
    <div class="auth-top">${brand('/')}${themeButton}</div>
    <div class="auth-form">${form}</div>
    <p class="auth-foot"><a href="/">${icon.left} Back to the site</a></p>
  </main>
</div>`,
    { bodyClass: 'is-auth' },
  );
}

export function renderLogin(email: string, error?: string): string {
  return authPage(
    'Sign in',
    html`<p class="lbl accent">Dashboard</p>
  <h1 class="a-title">Admin sign-in</h1>
  <p class="a-lead">Add work and clients to ndibrainwebje.com.</p>
  ${notice(false, error)}
  <form method="post" action="/admin/login" class="a-stack">
    <div class="fld"><label for="f-email">Email</label><input id="f-email" type="email" name="email" value="${email}" required autocomplete="username" ${email ? '' : raw('autofocus')}></div>
    ${passwordField({ name: 'password', label: 'Password', autocomplete: 'current-password', autofocus: !!email })}
    <button class="btn p lg a-wide" type="submit">Sign in ${icon.arrow()}</button>
  </form>`,
  );
}

export const PASSWORD_ERRORS: Record<string, string> = {
  current: 'The current password is not right.',
  short: `The new password needs at least ${MIN_PASSWORD} characters.`,
  long: `The new password can have at most ${MAX_PASSWORD} characters.`,
  mismatch: 'The two new passwords are not the same.',
  weak: 'Choose a password other than the default or the current one.',
};

/** The password fields, shared by the first-time page and the account page. */
export function passwordForm(email: string, mustChange: boolean): SafeHtml {
  return html`<form method="post" action="/admin/password" class="a-stack">
    <input type="hidden" name="email" value="${email}" autocomplete="username">
    ${passwordField({ name: 'current', label: 'Current password', autocomplete: 'current-password', autofocus: true })}
    ${passwordField({ name: 'next', label: 'New password', hint: `at least ${MIN_PASSWORD} characters`, autocomplete: 'new-password', minlength: MIN_PASSWORD })}
    ${passwordField({ name: 'confirm', label: 'New password again', autocomplete: 'new-password', minlength: MIN_PASSWORD })}
    <div class="btn-row"><button class="btn p" type="submit">Save password</button>${mustChange ? '' : html`<a class="btn s" href="/admin">Cancel</a>`}</div>
  </form>`;
}

/** First sign-in: the default password must be replaced before anything else. */
export function renderChoosePassword(email: string, error?: string): string {
  return authPage(
    'Choose your password',
    html`<p class="lbl accent">First sign-in</p>
  <h1 class="a-title">Choose your password</h1>
  <p class="a-lead">${email}</p>
  <p class="a-msg warn">You are still on the default password, which anyone who reads the code can see. Choose your own before using the dashboard.</p>
  ${notice(false, error ? PASSWORD_ERRORS[error] : undefined)}
  ${passwordForm(email, true)}`,
  );
}
