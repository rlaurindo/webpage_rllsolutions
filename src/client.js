function preference(key, value) {
  try {
    if (value === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, value);
  } catch {
    // The site still works when storage is disabled.
  }
}

document.querySelectorAll('[data-language]').forEach(link => {
  link.addEventListener('click', () => preference('rll-language', link.dataset.language));
});

const banner = document.querySelector('[data-cookie]');
if (banner) {
  banner.hidden = Boolean(preference('rll-cookie-choice-v1'));
  let trigger;
  document.querySelectorAll('[data-preferences]').forEach(button => {
    button.addEventListener('click', () => {
      trigger = button;
      banner.hidden = false;
      banner.querySelector('button').focus();
    });
  });
  banner.querySelectorAll('[data-choice]').forEach(button => {
    button.addEventListener('click', () => {
      preference('rll-cookie-choice-v1', button.dataset.choice);
      banner.hidden = true;
      (trigger || document.querySelector('.skip')).focus();
    });
  });
}

const form = document.querySelector('[data-contact]');
if (form) {
  const en = document.documentElement.lang === 'en';
  const status = form.querySelector('[data-status]');
  const submit = form.querySelector('button[type="submit"],button:not([type])');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    submit.disabled = true;
    status.textContent = en ? 'Sending…' : 'A enviar…';
    try {
      const response = await fetch(form.action, {method:'POST', body:new URLSearchParams(new FormData(form))});
      if (response.ok && (await response.json()).ok === true) {
        form.reset();
        status.textContent = en ? 'Your enquiry was sent.' : 'O seu pedido foi enviado.';
      } else if (response.status === 400) {
        status.textContent = en ? 'Check all fields and try again.' : 'Verifique os campos e tente novamente.';
      } else if (response.status === 429) {
        status.textContent = en ? 'Too many requests. Please try again later.' : 'Demasiados pedidos. Tente novamente mais tarde.';
      } else {
        throw new Error('Delivery unavailable');
      }
    } catch {
      status.textContent = en ? 'Could not send. Please use the email link on this page.' : 'Não foi possível enviar. Utilize o endereço de email indicado nesta página.';
    } finally {
      submit.disabled = false;
    }
  });
}
