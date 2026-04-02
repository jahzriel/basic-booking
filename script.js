// ── EmailJS config ──
const EMAILJS_SERVICE_ID  = 'service_8u6ehu6';
const EMAILJS_TEMPLATE_ID = 'template_0fxijyi';
const EMAILJS_PUBLIC_KEY  = 'SZ2JH3PBZOciTMtLW';

// ── Room data ──
const ROOMS = [
  { id: 'deluxe', icon: '🪶', name: 'Casa Huni', rate: 4500, desc: 'Garden view • 1 king bed' },
  { id: 'forest', icon: '😇', name: 'Casa Lipay',  rate: 7200, desc: 'Forest view • King + daybed' },
  { id: 'lake',   icon: '💧', name: 'Lake Chalet',   rate: 9800, desc: 'Lakefront • 2 bedrooms' },
  { id: 'villa',  icon: '🏡', name: 'Private Villa', rate: 18500, desc: '360° view • Full villa' },
];

// Days-from-today that are pre-booked (demo data)
const BOOKED_OFFSETS = [];

// ── App state ──
let state = {
  room: null,
  checkIn: null,
  checkOut: null,
  viewYear: 0,
  viewMonth: 0,
};

const today = new Date();
today.setHours(0, 0, 0, 0);
state.viewYear  = today.getFullYear();
state.viewMonth = today.getMonth();

let currentStep = 0;

// ── Availability helpers ──
function getBookedDates() {
  return BOOKED_OFFSETS.map(o => {
    const d = new Date(today);
    d.setDate(today.getDate() + o);
    return d.toDateString();
  });
}

function isBooked(date) {
  return getBookedDates().includes(date.toDateString());
}

function isRangeBooked(start, end) {
  const d = new Date(start);
  d.setDate(d.getDate() + 1);
  while (d < end) {
    if (isBooked(d)) return true;
    d.setDate(d.getDate() + 1);
  }
  return false;
}

// ── Room panel ──
function buildRooms() {
  const grid = document.getElementById('room-grid');
  grid.innerHTML = ROOMS.map(r => `
    <div class="room-card ${state.room === r.id ? 'selected' : ''}" onclick="selectRoom('${r.id}')">
      <div class="room-icon">${r.icon}</div>
      <div class="room-name">${r.name}</div>
      <div class="room-rate">₱<span>${r.rate.toLocaleString()}</span>/night</div>
      <div style="font-size:11px;color:var(--muted);margin-top:.25rem">${r.desc}</div>
    </div>
  `).join('');
}

function selectRoom(id) {
  state.room = id;
  buildRooms();
  document.getElementById('btn-room').disabled = false;
}

// ── Calendar panel ──
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];
const DAY_NAMES = ['Su','Mo','Tu','We','Th','Fr','Sa'];

function buildCalendar() {
  const { viewYear: y, viewMonth: m } = state;
  document.getElementById('cal-title').textContent = `${MONTHS[m]} ${y}`;

  const firstDay    = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();

  let html = DAY_NAMES.map(d => `<div class="cal-day-name">${d}</div>`).join('');

  for (let i = 0; i < firstDay; i++) {
    html += `<div class="cal-day empty"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(y, m, d);
    date.setHours(0, 0, 0, 0);

    const isPast   = date < today;
    const booked   = isBooked(date);
    const isStart  = state.checkIn  && date.toDateString() === state.checkIn.toDateString();
    const isEnd    = state.checkOut && date.toDateString() === state.checkOut.toDateString();
    const inRange  = state.checkIn && state.checkOut && date > state.checkIn && date < state.checkOut;
    const isToday  = date.toDateString() === today.toDateString();

    let cls = 'cal-day';
    if (isPast)              cls += ' past';
    else if (booked)         cls += ' booked';
    else if (isStart||isEnd) cls += ' selected-start';
    else if (inRange)        cls += ' selected-range';
    else                     cls += ' available';
    if (isToday)             cls += ' today';

    html += `<div class="${cls}" onclick="pickDate(${y},${m},${d})" title="${booked ? 'Not available' : 'Available'}">${d}</div>`;
  }

  document.getElementById('cal-grid').innerHTML = html;
}

function changeMonth(delta) {
  state.viewMonth += delta;
  if (state.viewMonth > 11) { state.viewMonth = 0;  state.viewYear++; }
  if (state.viewMonth < 0)  { state.viewMonth = 11; state.viewYear--; }
  buildCalendar();
}

function pickDate(y, m, d) {
  const date = new Date(y, m, d);
  date.setHours(0, 0, 0, 0);
  if (date < today || isBooked(date)) return;

  const notice = document.getElementById('date-notice');

  if (!state.checkIn || state.checkOut || date <= state.checkIn) {
    state.checkIn  = date;
    state.checkOut = null;
    notice.textContent = 'Check-in set. Now select your check-out date.';
  } else {
    if (isRangeBooked(state.checkIn, date)) {
      notice.textContent = '⚠ There are booked dates in this range. Please pick another.';
      state.checkIn  = null;
      state.checkOut = null;
      document.getElementById('btn-dates').disabled = true;
      buildCalendar();
      return;
    }
    state.checkOut = date;
    const nights = Math.round((state.checkOut - state.checkIn) / (1000 * 60 * 60 * 24));
    notice.textContent = `✓ ${formatDate(state.checkIn)} → ${formatDate(state.checkOut)} · ${nights} night${nights !== 1 ? 's' : ''}`;
    document.getElementById('btn-dates').disabled = false;
  }
  buildCalendar();
}

// ── Guest details panel ──
function validateDetails() {
  const ok =
    document.getElementById('fname').value.trim() &&
    document.getElementById('lname').value.trim() &&
    document.getElementById('email').value.includes('@');
  document.getElementById('btn-details').disabled = !ok;
}

// ── Summary panel ──
function buildSummary() {
  const room    = ROOMS.find(r => r.id === state.room);
  const nights  = Math.round((state.checkOut - state.checkIn) / (1000 * 60 * 60 * 24));
  const roomTotal  = room.rate * nights;
  const tax        = Math.round(roomTotal * 0.12);
  const serviceFee = Math.round(roomTotal * 0.05);
  const grand      = roomTotal + tax + serviceFee;

  const fname    = document.getElementById('fname').value;
  const lname    = document.getElementById('lname').value;
  const email    = document.getElementById('email').value;
  const adults   = document.getElementById('adults').value;
  const children = document.getElementById('children').value;

  document.getElementById('summary-card').innerHTML = `
    <div class="tag" style="margin-bottom:.75rem">Booking Details</div>
    <div class="summary-row"><span class="summary-label">Guest</span><span class="summary-value">${fname} ${lname}</span></div>
    <div class="summary-row"><span class="summary-label">Email</span><span class="summary-value">${email}</span></div>
    <div class="summary-row"><span class="summary-label">Room</span><span class="summary-value">${room.name}</span></div>
    <div class="summary-row"><span class="summary-label">Check-in</span><span class="summary-value">${formatDate(state.checkIn)}</span></div>
    <div class="summary-row"><span class="summary-label">Check-out</span><span class="summary-value">${formatDate(state.checkOut)}</span></div>
    <div class="summary-row"><span class="summary-label">Duration</span><span class="summary-value">${nights} night${nights !== 1 ? 's' : ''}</span></div>
    <div class="summary-row"><span class="summary-label">Guests</span><span class="summary-value">${adults} adult${adults !== '1' ? 's' : ''}, ${children} child${children !== '1' ? 'ren' : ''}</span></div>
    <div style="margin-top:.75rem;padding-top:.75rem;border-top:1px solid #f0f0f0">
      <div class="summary-row"><span class="summary-label">₱${room.rate.toLocaleString()} × ${nights} nights</span><span class="summary-value">₱${roomTotal.toLocaleString()}</span></div>
      <div class="summary-row"><span class="summary-label">VAT (12%)</span><span class="summary-value">₱${tax.toLocaleString()}</span></div>
      <div class="summary-row"><span class="summary-label">Service fee (5%)</span><span class="summary-value">₱${serviceFee.toLocaleString()}</span></div>
    </div>
    <div class="total-row">
      <span class="total-label">Total</span>
      <span class="total-amount">₱${grand.toLocaleString()}</span>
    </div>`;
}

// ── Confirmation ──
async function confirmBooking() {
  const room     = ROOMS.find(r => r.id === state.room);
  const nights   = Math.round((state.checkOut - state.checkIn) / (1000 * 60 * 60 * 24));
  const roomTotal  = room.rate * nights;
  const tax        = Math.round(roomTotal * 0.12);
  const serviceFee = Math.round(roomTotal * 0.05);
  const grand      = roomTotal + tax + serviceFee;
  const fname    = document.getElementById('fname').value;
  const lname    = document.getElementById('lname').value;
  const email    = document.getElementById('email').value;
  const phone    = document.getElementById('phone').value;
  const adults   = document.getElementById('adults').value;
  const children = document.getElementById('children').value;

  // Show sending state
  const confirmBtn = document.querySelector('#panel-3 .btn');
  confirmBtn.textContent = 'Sending confirmation...';
  confirmBtn.disabled = true;

  // Send email via EmailJS
  const templateParams = {
    to_email:    email,
    to_name:     `${fname} ${lname}`,
    room_name:   room.name,
    check_in:    formatDate(state.checkIn),
    check_out:   formatDate(state.checkOut),
    nights:      `${nights} night${nights !== 1 ? 's' : ''}`,
    adults:      adults,
    children:    children,
    phone:       phone,
    room_total:  `₱${roomTotal.toLocaleString()}`,
    vat:         `₱${tax.toLocaleString()}`,
    service_fee: `₱${serviceFee.toLocaleString()}`,
    grand_total: `₱${grand.toLocaleString()}`,
  };

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, templateParams);
    // Success screen
    document.querySelector('.main').innerHTML = `
      <div style="text-align:center;padding:3rem 1rem">
        <div style="font-size:48px;margin-bottom:1rem">🌿</div>
        <div class="tag" style="display:block;margin-bottom:.75rem">Booking Confirmed</div>
        <div style="font-family:'Cormorant Garamond',serif;font-size:1.8rem;color:var(--forest);margin-bottom:.75rem">Thank you, ${fname}!</div>
        <p style="font-size:14px;color:var(--muted);line-height:1.6;max-width:280px;margin:0 auto .75rem">
          Your reservation at <strong>${room.name}</strong> is confirmed for ${nights} night${nights !== 1 ? 's' : ''}.
        </p>
        <p style="font-size:13px;color:var(--muted)">Total charged: <strong style="color:var(--forest)">₱${grand.toLocaleString()}</strong></p>
        <p style="font-size:12px;color:var(--success);margin-top:1rem">✓ Confirmation email sent to ${email}</p>
        <button class="btn" style="max-width:220px;margin:1.5rem auto 0" onclick="location.reload()">Book Another Stay</button>
      </div>`;
  } catch (err) {
    // Error state
    confirmBtn.textContent = 'Confirm & Book Now';
    confirmBtn.disabled = false;
    const errBox = document.getElementById('email-error');
    if (errBox) {
      errBox.textContent = `⚠ Could not send email: ${err.text || err.message || 'Unknown error'}. Please try again.`;
      errBox.style.display = 'block';
    }
  }
}

// ── Step navigation ──
function goStep(n) {
  if (n >= currentStep || n === currentStep - 1) {
    document.querySelectorAll('.panel').forEach((p, i) => p.classList.toggle('active', i === n));
    document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', i === n));
    for (let i = 0; i < 4; i++) {
      const s = document.getElementById('s' + i);
      s.classList.toggle('active', i === n);
      s.classList.toggle('done', i < n);
    }
    currentStep = n;
    if (n === 1) buildCalendar();
    if (n === 3) buildSummary();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

// ── Helpers ──
function formatDate(d) {
  if (!d) return '—';
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

// ── Init ──
buildRooms();
