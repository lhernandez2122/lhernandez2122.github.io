// ============================================
// Legendary Metal Works Inc. - Main JavaScript
// ============================================

document.addEventListener('DOMContentLoaded', () => {

  // --- Mobile Navigation ---
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');

  if (hamburger) {
    hamburger.addEventListener('click', () => {
      hamburger.classList.toggle('active');
      navLinks.classList.toggle('active');
    });

    // Close mobile menu when a link is clicked
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navLinks.classList.remove('active');
      });
    });
  }

  // --- Header scroll effect ---
  const header = document.querySelector('.header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }
  });

  // --- Scroll animations ---
  const fadeElements = document.querySelectorAll('.fade-in');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  fadeElements.forEach(el => observer.observe(el));

  // --- Lead Tracking ---------------------------------------------------
  // Fires a GA4 event when a real lead happens. GA4 is configured in each
  // page's <head>; these events are what Google Ads imports as conversions.
  // Without them the Ads account records zero conversions no matter how many
  // leads actually come in.
  //
  // Guarded so a blocked or slow-loading gtag can never break form submission
  // or stop a phone call from dialling.
  function trackLead(eventName, label) {
    try {
      if (typeof gtag === 'function') {
        gtag('event', eventName, {
          event_category: 'lead',
          event_label: label,
          value: 1
        });
      }
    } catch (err) {
      // Tracking must never interfere with the user completing an action.
    }
  }

  // Phone taps are the main way customers reach a metal fabrication shop,
  // so they need to be counted alongside form fills.
  document.querySelectorAll('a[href^="tel:"]').forEach(link => {
    link.addEventListener('click', () => {
      trackLead('phone_click', 'Phone Tap - ' + (document.title || location.pathname));
    });
  });

  // The homepage lead form and the short quote forms on the service pages post
  // natively rather than going through the fetch handlers below, so they need
  // their own listener. GA4 sends via sendBeacon, which survives the page
  // unload that follows a native form POST.
  document.querySelectorAll('form.lead-form, form.quote-form').forEach(form => {
    form.addEventListener('submit', () => {
      const label = form.getAttribute('data-lead-label') || (document.title || location.pathname);
      trackLead('contact_form', label);
    });
  });

  // --- Contact Form ---
  const contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const formData = new FormData(contactForm);
      const data = Object.fromEntries(formData.entries());

      // Basic validation. Name and phone are all we need to call someone back —
      // every extra required field costs leads.
      if (!data.name || !data.phone) {
        alert('Please enter your name and phone number.');
        return;
      }

      if (data.email && !isValidEmail(data.email)) {
        alert('Please enter a valid email address.');
        return;
      }

      // Submit to Web3Forms
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      submitBtn.textContent = 'Sending...';
      submitBtn.disabled = true;

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData
      })
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          trackLead('contact_form', 'Contact Form');
          // Send the visitor to the thank-you page. That page URL is what
          // Google Ads counts as a conversion, so the redirect is not
          // cosmetic — without it the lead is invisible to the ad account.
          contactForm.reset();
          window.location.href = '/thank-you.html';
          return;
        } else {
          alert('Something went wrong. Please call us at (805) 396-9984.');
        }
        submitBtn.textContent = 'Send Message';
        submitBtn.disabled = false;
      })
      .catch(() => {
        alert('Something went wrong. Please call us at (805) 396-9984.');
        submitBtn.textContent = 'Send Message';
        submitBtn.disabled = false;
      });
    });
  }

  // --- Booking Form ---
  const bookingForm = document.getElementById('bookingForm');
  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const formData = new FormData(bookingForm);
      const data = Object.fromEntries(formData.entries());
      const selectedDate = document.getElementById('selectedDate').value;
      const selectedTime = document.getElementById('selectedTime').value;

      if (!data.name || !data.email || !data.phone || !selectedDate || !selectedTime) {
        alert('Please fill in all fields and select a date and time.');
        return;
      }

      // Submit to Web3Forms
      const submitBtn = bookingForm.querySelector('button[type="submit"]');
      submitBtn.textContent = 'Sending...';
      submitBtn.disabled = true;

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData
      })
      .then(res => res.json())
      .then(result => {
        if (result.success) {
          trackLead('booking_form', 'Consultation Booking');
          bookingForm.reset();
          window.location.href = '/thank-you.html';
          return;
        } else {
          alert('Something went wrong. Please call us at (805) 396-9984.');
        }
        submitBtn.textContent = 'Confirm Booking';
        submitBtn.disabled = false;
      })
      .catch(() => {
        alert('Something went wrong. Please call us at (805) 396-9984.');
        submitBtn.textContent = 'Confirm Booking';
        submitBtn.disabled = false;
      });
    });
  }

  // --- Email Validation ---
  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
});


// ============================================
// Booking Calendar
// ============================================
class BookingCalendar {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.today = new Date();
    this.currentMonth = this.today.getMonth();
    this.currentYear = this.today.getFullYear();
    this.selectedDate = null;

    this.render();
    this.attachNavEvents();
  }

  render() {
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const monthLabel = this.container.querySelector('.calendar-month');
    if (monthLabel) {
      monthLabel.textContent = `${monthNames[this.currentMonth]} ${this.currentYear}`;
    }

    const grid = this.container.querySelector('.calendar-days');
    if (!grid) return;

    grid.innerHTML = '';

    const firstDay = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();

    // Empty cells for days before the 1st
    for (let i = 0; i < firstDay; i++) {
      const empty = document.createElement('button');
      empty.className = 'calendar-day empty';
      empty.disabled = true;
      grid.appendChild(empty);
    }

    // Day cells
    for (let day = 1; day <= daysInMonth; day++) {
      const btn = document.createElement('button');
      btn.className = 'calendar-day';
      btn.textContent = day;

      const date = new Date(this.currentYear, this.currentMonth, day);

      // Disable past dates and weekends (Sunday=0, Saturday=6)
      if (date < new Date(this.today.getFullYear(), this.today.getMonth(), this.today.getDate()) ||
          date.getDay() === 0) {
        btn.classList.add('disabled');
        btn.disabled = true;
      } else {
        btn.addEventListener('click', () => this.selectDate(btn, date));
      }

      grid.appendChild(btn);
    }
  }

  selectDate(btn, date) {
    this.container.querySelectorAll('.calendar-day').forEach(d => d.classList.remove('selected'));
    btn.classList.add('selected');
    this.selectedDate = date;

    const dateInput = document.getElementById('selectedDate');
    if (dateInput) {
      dateInput.value = date.toISOString().split('T')[0];
    }

    // Show time slots
    const timeSlotsContainer = document.getElementById('timeSlots');
    if (timeSlotsContainer) {
      timeSlotsContainer.style.display = 'grid';
    }
  }

  attachNavEvents() {
    const prevBtn = this.container.querySelector('.calendar-prev');
    const nextBtn = this.container.querySelector('.calendar-next');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        this.currentMonth--;
        if (this.currentMonth < 0) {
          this.currentMonth = 11;
          this.currentYear--;
        }
        this.render();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.currentMonth++;
        if (this.currentMonth > 11) {
          this.currentMonth = 0;
          this.currentYear++;
        }
        this.render();
      });
    }
  }
}

// Initialize calendar on booking page
document.addEventListener('DOMContentLoaded', () => {
  new BookingCalendar('bookingCalendar');

  // Time slot selection
  document.querySelectorAll('.time-slot').forEach(slot => {
    slot.addEventListener('click', () => {
      document.querySelectorAll('.time-slot').forEach(s => s.classList.remove('selected'));
      slot.classList.add('selected');

      const timeInput = document.getElementById('selectedTime');
      if (timeInput) {
        timeInput.value = slot.dataset.time;
      }
    });
  });
});

// --- Lead source tagging ---
// When a visitor arrives from a Google Ads click (gclid/gbraid/wbraid) or a
// tagged link (utm_*), remember it and add it to every form, so the lead email
// says where the customer came from. Stored for 90 days so a visitor who
// clicks an ad today and fills the form later is still credited.
document.addEventListener('DOMContentLoaded', () => {
  const KEY = 'lmw_lead_source';
  const params = new URLSearchParams(location.search);
  const clickId = params.get('gclid') || params.get('gbraid') || params.get('wbraid') || '';
  const utmSource = params.get('utm_source') || '';
  let source = null;

  if (clickId || utmSource) {
    source = {
      source: clickId ? 'Google Ads' : utmSource,
      campaign: params.get('utm_campaign') || '',
      keyword: params.get('utm_term') || '',
      click_id: clickId,
      landing_page: location.pathname,
      ts: Date.now()
    };
    try { localStorage.setItem(KEY, JSON.stringify(source)); } catch (e) {}
  } else {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && Date.now() - saved.ts < 90 * 24 * 60 * 60 * 1000) source = saved;
    } catch (e) {}
  }

  const fields = {
    lead_source: source ? source.source : (document.referrer ? 'Website (referral/organic)' : 'Website (direct)'),
    lead_campaign: source ? source.campaign : '',
    lead_keyword: source ? source.keyword : '',
    lead_landing_page: source ? source.landing_page : location.pathname,
    gclid: source ? source.click_id : ''
  };

  document.querySelectorAll('form').forEach(form => {
    Object.keys(fields).forEach(name => {
      if (!fields[name] || form.querySelector('input[name="' + name + '"]')) return;
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = fields[name];
      form.appendChild(input);
    });
  });
});
