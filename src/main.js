const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const esc = (v = '') =>
  String(v).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));

const SITE_BASE = (() => {
  const path = window.location.pathname;
  if (path === '/veda' || path.startsWith('/veda/')) return '/veda';
  if (path === '/home_new' || path.startsWith('/home_new/')) return '/home_new';
  return '';
})();

const sitePath = path => {
  let clean = String(path || '').trim().replace(/^\/+/, '');
  // Avoid paths such as /veda/veda/images/... when JSON already contains the base.
  clean = clean.replace(/^(?:veda|home_new)\//, '');
  return `${SITE_BASE}/${clean}`;
};

// Used by service/project cards for images as well as JSON content paths.
const assetPath = path => sitePath(path);

const readJson = async name => {
  const r = await fetch(sitePath(`data/${name}.json`));
  if (!r.ok) throw new Error(`Unable to load ${name}.json`);
  return r.json();
};

let company, settings, services, projects, team, testimonials, faqs;

function setText(selector, value) {
  const el = $(selector);
  if (el) el.textContent = value || '';
}

function renderNav() {
  const nav = $('#main-nav');
  const links = (settings.navigation || []).filter(
    x => settings.sections?.[x.section] !== false
  );

  nav.innerHTML = links.map(x =>
    `<a href="${esc(x.href)}">${esc(x.label)}</a>`
  ).join('');
}

function applySectionFlags() {
  $$('[data-section]').forEach(section => {
    section.hidden =
      settings.sections?.[section.dataset.section] === false;
  });

  renderNav();
}

function renderServices() {
  const items = (services.items || []).filter(
    x => x.visible !== false
  );

  $('#services-grid').innerHTML = items.map(x => `
    <article class="service-card">
      <img src="${esc(assetPath(x.image))}" alt="" loading="lazy" width="64" height="64">
      <h3>${esc(x.name)}</h3>
      <p>${esc(x.description)}</p>
      <ul>
        ${(x.features || []).map(f => `<li>${esc(f)}</li>`).join('')}
      </ul>
      <button class="text-link" type="button" data-service="${esc(x.id)}">
        View service overview <span aria-hidden="true">→</span>
      </button>
    </article>
  `).join('') || '<p class="empty-state">Service information will be published soon.</p>';

  const select = $('#service-select');

  select.innerHTML =
    '<option value="">Select a service</option>' +
    items.map(x => `<option>${esc(x.name)}</option>`).join('');
}

function renderProjects(filter = 'All') {
  const items = (projects.items || []).filter(
    x => x.visible !== false
  );

  const categories = [
    'All',
    ...new Set(items.map(x => x.category))
  ];

  $('#project-filters').innerHTML = categories.map(c => `
    <button
      type="button"
      class="${c === filter ? 'active' : ''}"
      data-filter="${esc(c)}">
      ${esc(c)}
    </button>
  `).join('');

  const shown = filter === 'All'
    ? items
    : items.filter(x => x.category === filter);

  $('#projects-grid').innerHTML = shown.map(x => `
    <article class="project-card">
      <img
        src="${esc(assetPath(x.image || 'images/general/og-cover.webp'))}"
        alt="${esc(x.title)} project illustration"
        loading="lazy"
        width="900"
        height="620">

      <div class="project-content">
        <div class="project-meta">
          <span class="project-category">${esc(x.category)}</span>
          <span class="project-type">
            ${x.type === 'actual' ? 'Actual project' : 'Demonstration'}
          </span>
        </div>

        <h3>${esc(x.title)}</h3>
        <p>${esc(x.description)}</p>

        <div class="tags">
          ${(x.technologies || []).map(t =>
            `<span>${esc(t)}</span>`
          ).join('')}
        </div>

        ${x.type === 'demonstration'
          ? '<p class="project-disclaimer">Illustrative demonstration, not a client engagement.</p>'
          : ''
        }

        <button class="text-link" type="button" data-project="${esc(x.id)}">
          View project overview <span aria-hidden="true">→</span>
        </button>
      </div>
    </article>
  `).join('') || '<p class="empty-state">No projects in this category yet.</p>';
}

function renderTeam() {
  const items = (team.items || []).filter(
    x => x.visible !== false
  );

  $('#team-grid').innerHTML = items.length
    ? items.map(x => `
        <article class="service-card">
          <h3>${esc(x.name)}</h3>
          <p>${esc(x.role)}</p>
          <p>${esc(x.bio)}</p>
        </article>
      `).join('')
    : `
        <div class="team-empty">
          <span>VGS</span>
          <p>Team profiles coming soon.</p>
        </div>
      `;
}

function renderTestimonials() {
  const items = (testimonials.items || []).filter(
    x => x.visible !== false
  );

  $('#testimonials-grid').innerHTML = items.map(x => `
    <article class="testimonial-card">
      <p>“${esc(x.quote)}”</p>
      <b>${esc(x.name)}</b>
      <div class="muted">${esc(x.role || '')}</div>
    </article>
  `).join('') ||
  '<p class="empty-state">Verified client feedback will be added with permission.</p>';
}

function renderFaq() {
  const items = (faqs.items || []).filter(
    x => x.visible !== false
  );

  $('#faq-list').innerHTML = items.map(x => `
    <details>
      <summary>${esc(x.question)}</summary>
      <p>${esc(x.answer)}</p>
    </details>
  `).join('');
}

function buildStructuredData() {
  const base = settings.siteUrl || location.origin;

  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: company.name,
        url: base,
        description: company.description,
        email: company.email,
        telephone: company.phone || undefined,
        logo: `${base}${sitePath('images/logo/logo.webp')}`, 
        areaServed: [
          { "@type": "Country", name: "India" },
          { "@type": "Place", name: "International" }
        ]
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: company.name,
        description: company.seo?.description || company.description,
        publisher: { "@id": `${base}/#organization` }
      },
      {
        "@type": "WebPage",
        "@id": `${base}/#webpage`,
        url: base,
        name: company.seo?.title || company.name,
        description: company.seo?.description || company.description,
        isPartOf: { "@id": `${base}/#website` }
      }
    ]
  };

  $('#structured-data').textContent = JSON.stringify(data);
}

function populateCompany() {
  setText('[data-company="name"]', company.name);
  setText('[data-company="tagline"]', company.tagline);
  setText('#company-about', company.about);
  setText('#company-mission', company.mission);
  setText('#company-vision', company.vision);

  const a = $('#contact-email');
  if (a) {
    a.textContent = company.email || '';
    a.href = company.email ? `mailto:${company.email}` : '#';
  }

  // Phone and WhatsApp are read from data/company.json.
  const phone = String(company.phone || '').trim();
  const whatsapp = String(company.whatsapp || '').trim();
  const phoneDigits = phone.replace(/[^\\d+]/g, '');
  const whatsappDigits = whatsapp.replace(/\D/g, '');

  // Add links beside the email automatically; no HTML change is required.
  let contactLinks = $('#company-contact-links');
  if (!contactLinks && a?.parentElement) {
    contactLinks = document.createElement('div');
    contactLinks.id = 'company-contact-links';
    contactLinks.className = 'company-contact-links';
    a.insertAdjacentElement('afterend', contactLinks);
  }

  if (contactLinks) {
    contactLinks.innerHTML = '';
    if (phone) {
      const phoneLink = document.createElement('a');
      phoneLink.id = 'contact-phone';
      phoneLink.href = `tel:${phoneDigits}`;
      phoneLink.textContent = phone;
      phoneLink.setAttribute('aria-label', `Call ${phone}`);
      contactLinks.appendChild(phoneLink);
    }
    if (whatsappDigits) {
      const whatsappLink = document.createElement('a');
      const message = 'Hi, I found your contact number on the VedaGyanSetu website. I would like to discuss a project with your team. Please let me know how we can proceed.';
      whatsappLink.id = 'contact-whatsapp';
      whatsappLink.href = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`;
      whatsappLink.textContent = 'Chat on WhatsApp';
      whatsappLink.target = '_blank';
      whatsappLink.rel = 'noopener noreferrer';
      contactLinks.appendChild(whatsappLink);
    }
  }

  document.title = company.seo?.title || company.name;

  const d = $('meta[name="description"]');
  if (d) d.content = company.seo?.description || company.description;
}

function menu() {
  const button = $('.menu-toggle');
  const nav = $('#main-nav');

  button.addEventListener('click', () => {
    const open = nav.classList.toggle('open');

    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? '×' : '☰';
  });

  nav.addEventListener('click', e => {
    if (e.target.closest('a')) {
      nav.classList.remove('open');
      button.setAttribute('aria-expanded', 'false');
      button.textContent = '☰';
    }
  });
}

function setupDetailModal() {
  const modal = $('#detail-modal');
  const close = $('.modal-close');

  let previous = null;

  function open(title, category, description, items = [], disclaimer = '') {
    previous = document.activeElement;

    $('#modal-category').textContent = category;
    $('#modal-title').textContent = title;
    $('#modal-description').textContent = description;

    $('#modal-list').innerHTML = items.map(
      x => `<li>${esc(x)}</li>`
    ).join('');

    $('#modal-disclaimer').textContent = disclaimer;
    $('#modal-disclaimer').hidden = !disclaimer;

    modal.hidden = false;
    document.body.classList.add('no-scroll');
    close.focus();
  }

  function shut() {
    modal.hidden = true;
    document.body.classList.remove('no-scroll');
    previous?.focus();
  }

  $('#services-grid').addEventListener('click', e => {
    const b = e.target.closest('[data-service]');
    if (!b) return;

    const item = services.items.find(
      x => x.id === b.dataset.service
    );

    if (item) {
      open(
        item.name,
        'Service overview',
        item.description,
        item.features || []
      );
    }
  });

  $('#projects-grid').addEventListener('click', e => {
    const b = e.target.closest('[data-project]');
    if (!b) return;

    const item = projects.items.find(
      x => x.id === b.dataset.project
    );

    if (item) {
      open(
        item.title,
        `${item.category} · ${
          item.type === 'actual' ? 'Actual project' : 'Demonstration project'
        }`,
        item.description,
        item.technologies || [],
        item.type === 'demonstration'
          ? (item.disclaimer || 'Demonstration project. Not presented as a client engagement.')
          : item.disclaimer || ''
      );
    }
  });

  close.addEventListener('click', shut);

  modal.addEventListener('click', e => {
    if (e.target === modal) shut();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) shut();
  });
}

/* FORM SUCCESS POPUP */

function ensureSuccessPopup() {
  let modal = $('#vgs-success-modal');
  if (modal) return modal;

  if (!$('#vgs-success-popup-styles')) {
    const style = document.createElement('style');
    style.id = 'vgs-success-popup-styles';
    style.textContent = `
      #vgs-success-modal[hidden] { display: none !important; }
      #vgs-success-modal {
        position: fixed; inset: 0; z-index: 2000;
        display: grid; place-items: center; padding: 22px;
        background: rgba(4, 12, 30, .76); backdrop-filter: blur(7px);
      }
      #vgs-success-modal .vgs-success-card {
        position: relative; width: min(440px, 100%);
        padding: 38px 30px 30px; text-align: center;
        color: #14264b; background: #fff;
        border: 1px solid rgba(217,165,46,.45); border-radius: 22px;
        box-shadow: 0 28px 90px rgba(0,0,0,.32);
        animation: vgsPopupIn .22s ease-out;
      }
      #vgs-success-modal .vgs-success-icon {
        display: grid; place-items: center; width: 66px; height: 66px;
        margin: 0 auto 18px; border-radius: 50%;
        color: #16834a; background: #e8f6ee;
        font-size: 34px; font-weight: 800;
      }
      #vgs-success-modal h2 {
        margin: 0 0 12px; color: #14264b;
        font-size: clamp(24px, 5vw, 30px);
      }
      #vgs-success-modal p {
        margin: 0; color: #5d6b82; line-height: 1.7; font-size: 15px;
      }
      #vgs-success-modal .vgs-success-reference {
        margin-top: 14px; color: #9a7015; font-weight: 700;
      }
      #vgs-success-modal .vgs-success-close {
        margin-top: 24px; min-width: 135px; padding: 12px 25px;
        border: 0; border-radius: 9px; cursor: pointer;
        color: #fff; background: #14264b; font-weight: 700;
      }
      #vgs-success-modal .vgs-success-close:hover { background: #203b6b; }
      #vgs-success-modal .vgs-popup-contact {
        display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:22px;
      }
      #vgs-success-modal .vgs-popup-contact a {
        display:inline-flex; align-items:center; justify-content:center;
        padding:11px 16px; border:1px solid #d9a52e; border-radius:9px;
        color:#14264b; font-size:13px; font-weight:700; text-decoration:none;
      }
      #vgs-success-modal .vgs-popup-contact a:hover { background:#f3efe5; }
      @keyframes vgsPopupIn {
        from { opacity: 0; transform: translateY(10px) scale(.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }
      @media (prefers-reduced-motion: reduce) {
        #vgs-success-modal .vgs-success-card { animation: none; }
      }
    `;
    document.head.appendChild(style);
  }

  modal = document.createElement('div');
  modal.id = 'vgs-success-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'vgs-success-title');
  modal.innerHTML = `
    <div class="vgs-success-card" role="document">
      <div class="vgs-success-icon" aria-hidden="true">✓</div>
      <h2 id="vgs-success-title">Thank You for Contacting Us!</h2>
      <p id="vgs-success-message">
        Your enquiry form has been submitted. Our team will review your requirements.
        If you do not receive an acknowledgement email, please contact us directly
        using the email or WhatsApp options below. This on-screen message does not
        confirm that the email or spreadsheet has received your enquiry.
      </p>
      <p class="vgs-success-reference" id="vgs-success-reference" hidden></p>
      <div class="vgs-popup-contact">
        <a id="vgs-popup-email" href="mailto:vedagyanseturesearchsolutions@gmail.com">Email Us</a>
        <a id="vgs-popup-whatsapp" href="#" target="_blank" rel="noopener noreferrer">Chat on WhatsApp</a>
      </div>
      <button class="vgs-success-close" type="button">Close</button>
    </div>
  `;
  document.body.appendChild(modal);

  const close = () => {
    modal.hidden = true;
    document.body.classList.remove('no-scroll');
  };
  modal.querySelector('.vgs-success-close').addEventListener('click', close);
  modal.addEventListener('click', event => {
    if (event.target === modal) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !modal.hidden) close();
  });

  return modal;
}

function showSuccessPopup(reference) {
  const modal = ensureSuccessPopup();
  const ref = modal.querySelector('#vgs-success-reference');
  const emailLink = modal.querySelector('#vgs-popup-email');
  const whatsappLink = modal.querySelector('#vgs-popup-whatsapp');
  const email = String(company?.email || 'vedagyanseturesearchsolutions@gmail.com').trim();
  const whatsappDigits = String(company?.whatsapp || '').replace(/\D/g, '');
  const message = 'Hi, I found your contact number on the VedaGyanSetu website. I would like to discuss a project with your team. Please let me know how we can proceed.';
  emailLink.href = `mailto:${email}`;
  if (whatsappDigits) {
    whatsappLink.href = `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(message)}`;
    whatsappLink.hidden = false;
  } else {
    whatsappLink.hidden = true;
  }
  if (reference) {
    ref.textContent = `Your enquiry reference: ${reference}`;
    ref.hidden = false;
  } else {
    ref.textContent = '';
    ref.hidden = true;
  }
  modal.hidden = false;
  document.body.classList.add('no-scroll');
  modal.querySelector('.vgs-success-close').focus();
}

/* CONTACT FORM */

function setupForm() {
  const form = $('#contact-form');
  const status = $('#form-status');
  const submit = $('.form-submit');
  const endpoint = settings.contact?.appsScriptEndpoint || '';

  form.addEventListener('submit', e => {
    e.preventDefault();
    status.className = 'form-status';
    status.textContent = '';

    if (!form.reportValidity()) return;
    if (!endpoint || endpoint.includes('PASTE_DEPLOYED')) {
      status.textContent = 'The enquiry form is not configured yet. Please contact us by email or WhatsApp.';
      status.classList.add('error');
      return;
    }

    const data = Object.fromEntries(new FormData(form).entries());
    if (data.website) return;

    data.consent = Boolean(form.elements.consent.checked);
    data.source = 'website';
    data.submittedAt = new Date().toISOString();
    data.parentOrigin = window.location.origin;

    const frame = document.createElement('iframe');
    frame.name = `vgs-form-${Date.now()}`;
    frame.title = 'Enquiry submission';
    frame.hidden = true;
    frame.src = 'about:blank';

    const post = document.createElement('form');
    post.method = 'POST';
    post.action = endpoint;
    post.target = frame.name;
    post.enctype = 'application/x-www-form-urlencoded';
    post.hidden = true;

    const field = document.createElement('input');
    field.type = 'hidden';
    field.name = 'payload';
    field.value = JSON.stringify(data);
    post.appendChild(field);

    submit.disabled = true;
    submit.textContent = 'Submitting…';

    let sent = false;
    const restoreButton = () => {
      submit.disabled = false;
      submit.innerHTML = 'Submit enquiry <span>→</span>';
    };

    frame.addEventListener('load', function initialLoad() {
      frame.removeEventListener('load', initialLoad);
      document.body.appendChild(post);

      try {
        post.submit();
        sent = true;
        form.reset();
        status.textContent = 'Thank you. Your enquiry form has been submitted. If you do not receive an acknowledgement email, please contact us directly.';
        status.classList.add('success');
        showSuccessPopup();
      } catch (error) {
        console.error('VedaGyanSetu enquiry submission error:', error);
        status.textContent = 'We could not start the submission. Please contact us directly by email or WhatsApp.';
        status.classList.add('error');
      } finally {
        restoreButton();
        // Keep the hidden target alive briefly so the browser can complete the POST.
        window.setTimeout(() => {
          post.remove();
          frame.remove();
        }, 60000);
      }
    }, { once: true });

    document.body.appendChild(frame);
  });
}

/* INITIALIZE WEBSITE */

async function init() {
  try {
    [
      company,
      settings,
      services,
      projects,
      team,
      testimonials,
      faqs
    ] = await Promise.all([
      'company',
      'settings',
      'services',
      'projects',
      'team',
      'testimonials',
      'faq'
    ].map(readJson));

    populateCompany();
    applySectionFlags();

    renderServices();
    renderProjects();
    renderTeam();
    renderTestimonials();
    renderFaq();

    buildStructuredData();
    menu();
    setupDetailModal();
    setupForm();

    $('#year').textContent = new Date().getFullYear();

    $('#project-filters').addEventListener('click', e => {
      const b = e.target.closest('[data-filter]');
      if (b) renderProjects(b.dataset.filter);
    });

  } catch (err) {
    console.error(err);

    document.body.insertAdjacentHTML(
      'afterbegin',
      '<div class="empty-state">Some website content could not be loaded. Please refresh the page.</div>'
    );
  }
}

init();
