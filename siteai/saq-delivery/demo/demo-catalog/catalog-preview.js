'use strict';

const cityModal = document.querySelector('[data-saq-city-modal]');
const cityTriggers = [...document.querySelectorAll('[data-saq-city-trigger]')];

function closeCityMenus() {
  for (const trigger of cityTriggers) {
    document.getElementById(trigger.getAttribute('aria-controls')).hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
}

function openQuickView(productId) {
  if (!/^\d+$/.test(productId)) return;
  const button = document.querySelector('.open-quick-view[data-id="' + productId + '"]');
  if (!button || button.classList.contains('loading')) return;

  button.classList.add('loading');
  fetch('quick-view/' + productId + '.html', { credentials: 'omit' })
    .then(response => {
      if (!response.ok) throw new Error('Quick View: ' + response.status);
      return response.text();
    })
    .then(markup => {
      const $ = window.jQuery;
      $.magnificPopup.open({
        items: { src: $(markup), type: 'inline' },
        tClose: 'Закрыть (Esc)',
        removalDelay: 300,
        fixedContentPos: true,
        callbacks: {
          beforeOpen() {
            this.wrap.addClass('wd-popup-slide-from-left');
          },
          open() {
            $(this.content).find('.variations_form').each(function () {
              $(this).wc_variation_form();
            });
            $(document.body).trigger('woodmart-quick-view-displayed');
            $(document).trigger('wdQuickViewOpen');
            window.setTimeout(() => $(document).trigger('wdQuickViewOpen300'), 300);
          }
        }
      });
    })
    .catch(error => console.error(error))
    .finally(() => button.classList.remove('loading'));
}

document.addEventListener('click', event => {
  const trigger = event.target.closest('[data-saq-city-trigger]');
  if (trigger) {
    const open = trigger.getAttribute('aria-expanded') !== 'true';
    closeCityMenus();
    document.getElementById(trigger.getAttribute('aria-controls')).hidden = !open;
    trigger.setAttribute('aria-expanded', String(open));
    return;
  }

  const city = event.target.closest('[name="saq_city"]');
  if (city) {
    event.preventDefault();
    const name = city.textContent.trim();
    for (const cityTrigger of cityTriggers) {
      const label = cityTrigger.querySelector('.saq-city-routing__value');
      if (label) label.textContent = name;
      cityTrigger.setAttribute('aria-label', 'Город доставки: ' + name);
    }
    for (const option of document.querySelectorAll('[data-saq-city-option]')) {
      option.setAttribute('aria-selected', String(option.value === city.value));
    }
    if (cityModal) cityModal.remove();
    closeCityMenus();
    return;
  }

  if (!event.target.closest('[data-saq-city-menu]')) closeCityMenus();
  const product = event.target.closest('[data-catalog-product], .open-quick-view[data-id]');
  if (product) {
    event.preventDefault();
    openQuickView(product.dataset.catalogProduct || product.dataset.id);
    return;
  }
  if (event.target.closest('[data-disabled-action], .single_add_to_cart_button, .add_to_cart_button')) {
    event.preventDefault();
  }
}, true);

document.addEventListener('submit', event => {
  event.preventDefault();
  const search = event.target.querySelector('input[name="s"]');
  if (!search) return;
  const query = search.value.trim().toLocaleLowerCase('ru');
  if (!query) return;

  const cards = [...document.querySelectorAll('.wd-product')];
  const card = cards.find(item =>
    item.querySelector('.wd-entities-title').textContent.toLocaleLowerCase('ru').includes(query)
  );
  if (card) openQuickView(card.dataset.id);
  search.setCustomValidity(card ? '' : 'Товары не найдены');
  if (!card) search.reportValidity();
});

document.addEventListener('input', event => {
  if (event.target.matches('input[name="s"]')) event.target.setCustomValidity('');
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeCityMenus();
});
