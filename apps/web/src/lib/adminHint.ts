const KEY = 'psychosis.admin';

export function markAdmin() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event('psychosis:admin'));
}

export function clearAdmin() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* private mode */
  }
  window.dispatchEvent(new Event('psychosis:admin'));
}

export function hasAdminHint() {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
