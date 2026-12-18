/* =========================================================
   QueueQR — interactive prototype
   No framework, no build step. State lives in localStorage.
   ========================================================= */

(() => {
  'use strict';

  // ---------- tiny helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const money = (n) => '₹' + Number(n).toLocaleString('en-IN');
  const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;

  // ---------- theme ----------
  const THEME_KEY = 'queueqr-theme';

  function currentTheme() {
    return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme, persist = true) {
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    if (persist) {
      try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'dark' ? '#000000' : '#F6F3ED');
    syncThemeButtons(next);
  }

  function toggleTheme() {
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  }

  function syncThemeButtons(theme = currentTheme()) {
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    document.querySelectorAll('[data-action="toggle-theme"]').forEach((btn) => {
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
    });
  }

  const themeToggleHTML = () => {
    const theme = currentTheme();
    const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    return `<button class="theme-toggle" type="button" data-action="toggle-theme" aria-label="${label}" title="${label}">${icon(theme === 'dark' ? 'sun' : 'moon')}</button>`;
  };
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const uid = (prefix = 'bk') => prefix + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
  const todayISO = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const addDaysISO = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const dateFromISO = (iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) => dateFromISO(iso).toLocaleDateString('en-IN', opts);
  const fmtDateTime = (ts) => {
    const d = new Date(ts);
    const isToday = d.toDateString() === new Date().toDateString();
    return (isToday ? 'Today' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })) + ', ' +
      d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  };
  const pageUrl = (hash) => location.href.split('#')[0] + hash;

  // ---------- catalogue ----------
  const DEPARTMENTS = [
    { name: 'General Medicine', icon: 'stethoscope', color: '#B54A21', soft: '#F3E5DD', blurb: 'Physician consults & routine care' },
    { name: 'Cardiology', icon: 'heart', color: '#B54A21', soft: '#F3E5DD', blurb: 'Heart health & follow-ups' },
    { name: 'Dermatology', icon: 'sparkles', color: '#B54A21', soft: '#F3E5DD', blurb: 'Skin, hair & nail concerns' },
    { name: 'Orthopaedics', icon: 'bone', color: '#B54A21', soft: '#F3E5DD', blurb: 'Bones, joints & mobility' },
    { name: 'Paediatrics', icon: 'baby', color: '#B54A21', soft: '#F3E5DD', blurb: 'Care for children' },
    { name: 'Diagnostics', icon: 'flask', color: '#B54A21', soft: '#F3E5DD', blurb: 'Lab tests, scans & imaging' },
    { name: 'Dental', icon: 'tooth', color: '#B54A21', soft: '#F3E5DD', blurb: 'Dental consults & procedures' },
    { name: 'Urology', icon: 'crosshair', color: '#B54A21', soft: '#F3E5DD', blurb: 'Urinary & prostate care' },
    { name: 'Nephrology', icon: 'flask', color: '#B54A21', soft: '#F3E5DD', blurb: 'Kidney health & follow-ups' },
    { name: 'Rheumatology', icon: 'bone', color: '#B54A21', soft: '#F3E5DD', blurb: 'Arthritis & autoimmune care' }
  ];

  const LOCATIONS = [
    { name: 'All Bengaluru', detail: 'Every listed hospital and pharmacy', coords: [12.9716, 77.5946] },
    { name: 'Indiranagar', detail: 'East Bengaluru', coords: [12.9719, 77.6412] },
    { name: 'Koramangala', detail: 'South-east Bengaluru', coords: [12.9352, 77.6245] },
    { name: 'HSR Layout', detail: 'South-east Bengaluru', coords: [12.9121, 77.6446] },
    { name: 'Jayanagar', detail: 'South Bengaluru', coords: [12.9308, 77.5838] },
    { name: 'Malleshwaram', detail: 'North-west Bengaluru', coords: [13.0035, 77.5709] },
    { name: 'Rajajinagar', detail: 'West Bengaluru', coords: [12.9916, 77.5540] },
    { name: 'RR Nagar', detail: 'Rajarajeshwari Nagar', coords: [12.9272, 77.5180] },
    { name: 'Whitefield', detail: 'East Bengaluru', coords: [12.9698, 77.7500] },
    { name: 'Electronic City', detail: 'South Bengaluru', coords: [12.8452, 77.6602] },
    { name: 'Yelahanka', detail: 'North Bengaluru', coords: [13.1007, 77.5963] }
  ];

  const MAPS_BASE = 'https://www.google.com/maps';
  const mapsSearchUrl = (name, address) => `${MAPS_BASE}/search/?api=1&query=${encodeURIComponent(name + ', ' + address)}`;
  const mapsDirectionsUrl = (name, address) => `${MAPS_BASE}/dir/?api=1&destination=${encodeURIComponent(name + ', ' + address)}`;

  // Facility names, addresses, phones and official pages below were checked against
  // public hospital/pharmacy sources in November 2026. Ratings, fees, availability,
  // queue positions and wait times are simulated demo data.
  const CLINICS = [
    {
      id: 'manipal-indiranagar', name: 'Manipal Clinic Indiranagar', short: 'Manipal Indiranagar', prefix: 'MI', monogram: 'MI',
      type: 'Multispeciality clinic', area: 'Indiranagar',
      address: '#352, Chinmaya Mission Hospital Rd, Stage 2, Hoysala Nagar, Indiranagar, Bengaluru 560038',
      coords: [12.9784, 77.6408], rating: 4.7, reviews: 284, fee: 700, open: true, hours: 'OPD hours vary · call ahead',
      phone: '+91 80 2222 1111', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.manipalhospitals.com/clinics-indiranagar/', sourceName: 'Manipal Hospitals',
      departments: ['General Medicine', 'Urology', 'Rheumatology'],
      tags: ['Multispeciality clinic', 'Infectious diseases', 'Urology', 'Rheumatology'],
      about: 'An outpatient clinic of the Manipal Hospitals network on Chinmaya Mission Hospital Road, Indiranagar. The hospital lists more than 20 specialities here, including internal medicine, urology and rheumatology.',
      doctors: [
        { id: 'neha-mishra', name: 'Dr. Neha Mishra', dept: 'General Medicine', qualification: 'HOD & Consultant – Infectious Diseases', next: 'Today, 10:30 AM', initials: 'NM', tone: 'teal' },
        { id: 'sarat-dash', name: 'Dr. Sarat Chandra Dash', dept: 'Urology', qualification: 'Consultant – Urology', next: 'Today, 11:15 AM', initials: 'SD', tone: 'blue' },
        { id: 'abhishek-patil', name: 'Dr. Abhishek Patil', dept: 'Rheumatology', qualification: 'HOD & Consultant – Rheumatology & Clinical Immunology', next: 'Today, 12:00 PM', initials: 'AP', tone: 'gold' }
      ],
      services: [
        { id: 'gm-consult', name: 'General medicine consultation', dept: 'General Medicine', fee: 700, duration: '15 min', note: 'Fever, infections and routine physician review.' },
        { id: 'id-consult', name: 'Infectious disease consultation', dept: 'General Medicine', fee: 900, duration: '20 min', note: 'Complex or recurrent infections; call to confirm availability.' },
        { id: 'urology-consult', name: 'Urology consultation', dept: 'Urology', fee: 800, duration: '20 min', note: 'Urinary, prostate and kidney-related concerns.' },
        { id: 'rheum-consult', name: 'Rheumatology consultation', dept: 'Rheumatology', fee: 800, duration: '20 min', note: 'Arthritis, autoimmune and joint pain review.' }
      ]
    },
    {
      id: 'st-johns-koramangala', name: "St. John's Medical College Hospital", short: "St. John's Hospital", prefix: 'SJ', monogram: 'SJ',
      type: 'Teaching hospital', area: 'Koramangala',
      address: 'Sarjapur Road, John Nagar, Koramangala, Bengaluru 560034',
      coords: [12.9345, 77.6205], rating: 4.6, reviews: 1204, fee: 300, open: true, hours: 'Open 24 hours',
      phone: '+91 80 2206 5000', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.stjohns.in/hospital/', sourceName: "St. John's Medical College Hospital",
      departments: ['Cardiology', 'Paediatrics', 'Orthopaedics'],
      tags: ['Teaching hospital', 'Cardiology', 'Paediatrics', 'Orthopaedics'],
      about: 'A teaching hospital and medical college on Sarjapur Road in Koramangala. The hospital provides multi-speciality care and runs a 24-hour emergency service.',
      doctors: [
        { id: 'kiron-varghese', name: 'Dr. Kiron Varghese', dept: 'Cardiology', qualification: 'Consultant Cardiologist', next: 'Today, 10:00 AM', initials: 'KV', tone: 'coral' },
        { id: 'deena-kumari', name: 'Dr. Deena Kumari S', dept: 'Paediatrics', qualification: 'Consultant Paediatrician – Paediatric Intensive Care', next: 'Today, 11:30 AM', initials: 'DK', tone: 'blue' },
        { id: 'manohar-rao', name: 'Dr. Manohar Rao H.R.', dept: 'Orthopaedics', qualification: 'Assistant Professor – Orthopaedics', next: 'Today, 12:15 PM', initials: 'MR', tone: 'teal' }
      ],
      services: [
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 500, duration: '20 min', note: 'Heart health reviews, blood pressure and follow-ups.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 250, duration: '15 min', note: 'Resting electrocardiogram with report.' },
        { id: 'child-consult', name: 'Child consultation', dept: 'Paediatrics', fee: 400, duration: '20 min', note: 'Common childhood illnesses and growth checks.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 500, duration: '20 min', note: 'Joint pain, fractures and mobility concerns.' }
      ]
    },
    {
      id: 'narayana-hsr', name: 'Narayana Multispeciality Hospital, HSR Layout', short: 'Narayana HSR', prefix: 'NH', monogram: 'NH',
      type: 'Multispeciality hospital', area: 'HSR Layout',
      address: 'Basant Health Centre Building, No. 1, 18th Main, opp. HSR Club, Sector 3, HSR Layout, Bengaluru 560102',
      coords: [12.9121, 77.6446], rating: 4.6, reviews: 638, fee: 500, open: true, hours: 'Open 24 hours',
      phone: '+91 80 6926 6140', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.narayanahealth.org/hospitals-clinics/bangalore/narayana-multispeciality-hospital-hsr-bangalore', sourceName: 'Narayana Health',
      departments: ['General Medicine', 'Dermatology', 'Paediatrics', 'Orthopaedics'],
      tags: ['Multispeciality hospital', 'General medicine', 'Dermatology', 'Paediatrics'],
      about: 'A Narayana Health multispeciality hospital in Sector 3, HSR Layout, opposite the HSR Club. The hospital lists general medicine, dermatology, paediatrics and orthopaedics among its services.',
      doctors: [
        { id: 'gowtham', name: 'Dr. Gowtham', dept: 'General Medicine', qualification: 'General Practitioner', next: 'Today, 10:15 AM', initials: 'G', tone: 'teal' },
        { id: 'uday-kumar', name: 'Dr. Uday Kumar', dept: 'Dermatology', qualification: 'Consultant Dermatologist', next: 'Today, 11:00 AM', initials: 'UK', tone: 'gold' },
        { id: 'abhinav-malhotra', name: 'Dr. Abhinav Malhotra', dept: 'Paediatrics', qualification: 'Consultant Paediatrician', next: 'Today, 11:45 AM', initials: 'AM', tone: 'blue' },
        { id: 'mj-saji', name: 'Dr. M J Saji', dept: 'Orthopaedics', qualification: 'Consultant Orthopaedic Surgeon', next: 'Today, 12:30 PM', initials: 'MS', tone: 'coral' }
      ],
      services: [
        { id: 'gm-consult', name: 'General medicine consultation', dept: 'General Medicine', fee: 500, duration: '15 min', note: 'Fever, cough and routine health concerns.' },
        { id: 'derm-consult', name: 'Dermatology consultation', dept: 'Dermatology', fee: 600, duration: '20 min', note: 'Acne, rashes, hair loss and skin allergies.' },
        { id: 'child-consult', name: 'Child consultation', dept: 'Paediatrics', fee: 550, duration: '20 min', note: 'Common illnesses and growth checks.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 650, duration: '20 min', note: 'Back, knee, shoulder and sports injuries.' }
      ]
    },
    {
      id: 'sagar-jayanagar', name: 'Sagar Hospitals, Jayanagar', short: 'Sagar Jayanagar', prefix: 'SG', monogram: 'SG',
      type: 'Multispeciality hospital', area: 'Jayanagar',
      address: '#44/54, 30th Cross Road, Tilak Nagar, Jayanagar, Bengaluru 560041',
      coords: [12.9308, 77.5838], rating: 4.7, reviews: 932, fee: 500, open: true, hours: 'Open 24 hours',
      phone: '+91 80 6955 5555', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.sagarhospitals.in/', sourceName: 'Sagar Hospitals',
      departments: ['General Medicine', 'Cardiology', 'Paediatrics', 'Orthopaedics'],
      tags: ['Multispeciality hospital', 'Cardiology', 'Paediatrics', 'NABH accredited'],
      about: 'A NABH-accredited multispeciality hospital on 30th Cross Road, Tilak Nagar, Jayanagar. Sagar Hospitals lists cardiology, internal medicine, paediatrics and orthopaedics among its departments.',
      doctors: [
        { id: 'b-k-raghunandan', name: 'Dr. B K Raghunandan', dept: 'Cardiology', qualification: 'Consultant Cardiologist', next: 'Today, 10:45 AM', initials: 'BR', tone: 'coral' },
        { id: 'raghunath-c-n', name: 'Dr. Raghunath C N', dept: 'Paediatrics', qualification: 'Consultant Paediatrician', next: 'Today, 11:30 AM', initials: 'RC', tone: 'blue' },
        { id: 'chethan-nagaraj', name: 'Dr. Chethan Nagaraj', dept: 'Orthopaedics', qualification: 'Consultant Orthopaedic, Arthroscopy & Joint Replacement Surgeon', next: 'Today, 12:00 PM', initials: 'CN', tone: 'teal' },
        { id: 'dwijendra-prasad', name: 'Dr. Dwijendra Prasad', dept: 'General Medicine', qualification: 'Consultant Internal Medicine', next: 'Today, 12:30 PM', initials: 'DP', tone: 'gold' }
      ],
      services: [
        { id: 'gm-consult', name: 'Internal medicine consultation', dept: 'General Medicine', fee: 500, duration: '20 min', note: 'Adult general medicine and follow-up care.' },
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 600, duration: '20 min', note: 'Heart health, blood pressure and cholesterol reviews.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 300, duration: '15 min', note: 'Resting ECG with same-day report.' },
        { id: 'child-consult', name: 'Child consultation', dept: 'Paediatrics', fee: 500, duration: '20 min', note: 'Fever, nutrition and routine child health checks.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 600, duration: '20 min', note: 'Joint pain, injury and mobility concerns.' }
      ]
    },
    {
      id: 'manipal-malleshwaram', name: 'Manipal Hospital Malleshwaram', short: 'Manipal Malleshwaram', prefix: 'MM', monogram: 'MM',
      type: 'Multispeciality hospital', area: 'Malleshwaram',
      address: 'No. 71, 11th Main Road, opposite Railway Station, Malleshwaram, Bengaluru 560003',
      coords: [13.0035, 77.5709], rating: 4.6, reviews: 741, fee: 700, open: true, hours: 'Open 24 hours',
      phone: '1800 102 5555', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.manipalhospitals.com/malleshwaram/', sourceName: 'Manipal Hospitals',
      departments: ['General Medicine', 'Dermatology', 'Orthopaedics'],
      tags: ['Multispeciality hospital', 'Internal medicine', 'Dermatology', 'Orthopaedics'],
      about: 'A Manipal Hospitals multispeciality hospital on 11th Main Road, Malleshwaram, opposite the railway station. Publicly listed consultants include internal medicine, dermatology and orthopaedics.',
      doctors: [
        { id: 'sharada-shekar', name: 'Dr. Sharada Shekar', dept: 'General Medicine', qualification: 'Consultant – Internal Medicine', next: 'Today, 10:30 AM', initials: 'SS', tone: 'teal' },
        { id: 'ritika-shanmugam', name: 'Dr. Ritika Shanmugam', dept: 'Dermatology', qualification: 'Consultant – Dermatology & Cosmetology', next: 'Today, 11:15 AM', initials: 'RS', tone: 'gold' },
        { id: 'anand-galagali', name: 'Dr. Anand T Galagali', dept: 'Orthopaedics', qualification: 'Consultant Orthopaedic Surgeon', next: 'Today, 12:00 PM', initials: 'AG', tone: 'blue' }
      ],
      services: [
        { id: 'gm-consult', name: 'Internal medicine consultation', dept: 'General Medicine', fee: 700, duration: '20 min', note: 'Adult medicine, diabetes and routine reviews.' },
        { id: 'derm-consult', name: 'Dermatology consultation', dept: 'Dermatology', fee: 750, duration: '20 min', note: 'Skin, hair and nail concerns.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 750, duration: '20 min', note: 'Bone, joint and mobility concerns.' }
      ]
    },
    {
      id: 'fortis-rajajinagar', name: 'Fortis Hospital, Rajajinagar', short: 'Fortis Rajajinagar', prefix: 'FR', monogram: 'FR',
      type: 'Multispeciality hospital', area: 'Rajajinagar',
      address: '111, Chord Road, opp. Rajajinagar 1st Block, 2nd Stage, Bengaluru 560086',
      coords: [12.9916, 77.5540], rating: 4.6, reviews: 588, fee: 800, open: true, hours: 'Open 24 hours',
      phone: '+91 95383 11144', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.fortishealthcare.com/location/fortis-hospital-rajajinagar-bengaluru', sourceName: 'Fortis Healthcare',
      departments: ['General Medicine', 'Nephrology'],
      tags: ['Multispeciality hospital', 'Internal medicine', 'Nephrology', 'NABH accredited'],
      about: 'A 48-bed NABH-accredited multispeciality hospital on Chord Road, Rajajinagar, with 2 operating theatres and 10 ICU beds according to Fortis Healthcare.',
      doctors: [
        { id: 'ramachandra-prabhu', name: 'Dr. Ramachandra Prabhu H D', dept: 'General Medicine', qualification: 'Senior Consultant – Internal Medicine', next: 'Today, 10:45 AM', initials: 'RP', tone: 'teal' },
        { id: 'kc-gurudev', name: 'Dr. K C Gurudev', dept: 'Nephrology', qualification: 'Senior Consultant – Nephrology', next: 'Today, 11:30 AM', initials: 'KG', tone: 'blue' }
      ],
      services: [
        { id: 'gm-consult', name: 'Internal medicine consultation', dept: 'General Medicine', fee: 800, duration: '20 min', note: 'Adult general medicine and follow-up care.' },
        { id: 'nephro-consult', name: 'Nephrology consultation', dept: 'Nephrology', fee: 900, duration: '20 min', note: 'Kidney health reviews and follow-up care.' },
        { id: 'kidney-review', name: 'Kidney function review', dept: 'Nephrology', fee: 600, duration: '15 min', note: 'Review of kidney function reports; bring recent tests.' }
      ]
    },
    {
      id: 'sparsh-rr-nagar', name: 'SPARSH Hospital, RR Nagar', short: 'SPARSH RR Nagar', prefix: 'SR', monogram: 'SR',
      type: 'Multispeciality hospital', area: 'RR Nagar',
      address: '8, Ideal Homes HBCS Layout, Javarandoddi, RR Nagar, Bengaluru 560098',
      coords: [12.9272, 77.5180], rating: 4.7, reviews: 856, fee: 700, open: true, hours: 'Open 24 hours',
      phone: '+91 80 6591 4602', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.sparshhospital.com/hospitals/ss-sparsh-hospital-rr-nagar/', sourceName: 'SPARSH Hospital',
      departments: ['General Medicine', 'Cardiology', 'Orthopaedics', 'Diagnostics'],
      tags: ['Multispeciality hospital', 'Cardiac sciences', 'Orthopaedics', 'Radiology'],
      about: 'A 400-bed tertiary care hospital on Mysore Road in Rajarajeshwari Nagar, according to SPARSH Hospital. It lists cardiac sciences, orthopaedics, general medicine and radiology.',
      doctors: [
        { id: 'hemanth-hp', name: 'Dr. Hemanth H.P.', dept: 'General Medicine', qualification: 'Consultant – General Medicine', next: 'Today, 10:15 AM', initials: 'HH', tone: 'teal' },
        { id: 'chandrashekara-cm', name: 'Dr. Chandrashekara C M', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 11:00 AM', initials: 'CC', tone: 'gold' },
        { id: 'ashwini-pasarad', name: 'Dr. Ashwini Kumar Pasarad', dept: 'Cardiology', qualification: 'Consultant – Cardiac Sciences', next: 'Today, 11:45 AM', initials: 'AP', tone: 'coral' },
        { id: 'indiresh-desai', name: 'Dr. Indiresh Desai', dept: 'Diagnostics', qualification: 'Consultant – Radiology', next: 'Today, 12:30 PM', initials: 'ID', tone: 'blue' }
      ],
      services: [
        { id: 'gm-consult', name: 'General medicine consultation', dept: 'General Medicine', fee: 700, duration: '20 min', note: 'Adult general medicine and routine reviews.' },
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 800, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 350, duration: '15 min', note: 'Resting ECG with report.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 750, duration: '20 min', note: 'Bone, joint and mobility concerns.' },
        { id: 'xray', name: 'Digital X-ray', dept: 'Diagnostics', fee: 500, duration: '15 min', note: 'Single view with radiologist report.' }
      ]
    },
    {
      id: 'pathway-rr-nagar', name: 'Pathway Hospital, RR Nagar', short: 'Pathway Hospital', prefix: 'PW', monogram: 'PW',
      type: 'Multispeciality hospital', area: 'RR Nagar',
      address: '1280, Uttarahalli–Kengeri Main Road, Channasandra, RR Nagar, Bengaluru 560098',
      coords: [12.9107, 77.5436], rating: 4.6, reviews: 274, fee: 600, open: true, hours: 'Open 24 hours',
      phone: '+91 96111 55155', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://pathwayhospitals.com/', sourceName: 'Pathway Hospitals',
      departments: ['General Medicine', 'Cardiology', 'Orthopaedics', 'Dermatology', 'Paediatrics', 'Urology', 'Nephrology', 'Diagnostics'],
      tags: ['Multispeciality hospital', '24/7 emergency', 'Cardiology', 'Orthopaedics', 'Paediatrics'],
      about: 'A 24-hour multispeciality hospital on Uttarahalli–Kengeri Main Road in Rajarajeshwari Nagar. Pathway Hospitals lists cardiology, orthopaedics, general medicine, paediatrics, urology and emergency care among its departments.',
      doctors: [
        { id: 'mohan-s', name: 'Dr. Mohan S', dept: 'Cardiology', qualification: 'Consultant – Cardiology', next: 'Today, 10:30 AM', initials: 'MS', tone: 'coral' },
        { id: 'shashank-joshi', name: 'Dr. Shashank Joshi', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 11:15 AM', initials: 'SJ', tone: 'blue' },
        { id: 'shruthi-k', name: 'Dr. Shruthi K', dept: 'General Medicine', qualification: 'Consultant – General Medicine', next: 'Today, 11:45 AM', initials: 'SK', tone: 'teal' },
        { id: 'sandeep-ma', name: 'Dr. Sandeep M A', dept: 'Dermatology', qualification: 'Consultant – Dermatology', next: 'Today, 12:15 PM', initials: 'SM', tone: 'gold' },
        { id: 'shilpa-bai-n', name: 'Dr. Shilpa Bai N', dept: 'Paediatrics', qualification: 'Consultant – Paediatrician & Neonatologist', next: 'Today, 12:30 PM', initials: 'SB', tone: 'teal' }
      ],
      services: [
        { id: 'gm-consult', name: 'General medicine consultation', dept: 'General Medicine', fee: 600, duration: '20 min', note: 'Adult medicine, fever and routine reviews.' },
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 700, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 700, duration: '20 min', note: 'Bone, joint and mobility concerns.' },
        { id: 'derm-consult', name: 'Dermatology consultation', dept: 'Dermatology', fee: 650, duration: '20 min', note: 'Skin, hair and nail concerns.' },
        { id: 'child-consult', name: 'Paediatric consultation', dept: 'Paediatrics', fee: 600, duration: '20 min', note: 'Child health checks and common illnesses.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 300, duration: '15 min', note: 'Resting ECG with report.' }
      ]
    },
    {
      id: 'anugraha-rr-nagar', name: 'Anugraha Speciality Clinic & Diagnostics', short: 'Anugraha Clinic', prefix: 'AN', monogram: 'AN',
      type: 'Speciality clinic & diagnostics', area: 'RR Nagar',
      address: 'Block 3, 268, Dr H. Srinivasaiah Road, BEML Layout 3rd Stage, RR Nagar, Bengaluru 560098',
      coords: [12.9253, 77.5094], rating: 4.6, reviews: 162, fee: 500, open: true, hours: 'Mon–Sat · 8:30 AM – 8:30 PM',
      phone: '+91 89511 42973', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://anugrahaclinics.com/', sourceName: 'Anugraha Clinics',
      departments: ['General Medicine', 'Orthopaedics', 'Nephrology', 'Dental', 'Diagnostics'],
      tags: ['Speciality clinic', 'Orthopaedics', 'Nephrology', 'Dental care', 'Diagnostics'],
      about: 'A speciality clinic and diagnostic centre in BEML Layout 3rd Stage, Rajarajeshwari Nagar. Publicly listed consultants cover orthopaedics and sports medicine, nephrology, general medicine and dental care.',
      doctors: [
        { id: 'chidanand-kjc', name: 'Dr. Chidanand K. J. C.', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics & Sports Medicine', next: 'Today, 10:30 AM', initials: 'CC', tone: 'blue' },
        { id: 'adarsh-h', name: 'Dr. Adarsh H.', dept: 'Dental', qualification: 'Consultant – Dental Surgery', next: 'Today, 11:15 AM', initials: 'AH', tone: 'gold' },
        { id: 'anil-kumar-bt', name: 'Dr. Anil Kumar B. T.', dept: 'Nephrology', qualification: 'Consultant – Nephrology', next: 'Today, 11:45 AM', initials: 'AK', tone: 'teal' },
        { id: 'srinivas', name: 'Dr. Srinivas', dept: 'General Medicine', qualification: 'Consultant – Internal Medicine', next: 'Today, 12:15 PM', initials: 'S', tone: 'coral' },
        { id: 'naveen-ganjoo', name: 'Dr. Naveen Ganjoo', dept: 'General Medicine', qualification: 'Consultant – Gastroenterology & Hepatology', next: 'Today, 12:30 PM', initials: 'NG', tone: 'teal' }
      ],
      services: [
        { id: 'gm-consult', name: 'Internal medicine consultation', dept: 'General Medicine', fee: 500, duration: '20 min', note: 'Adult medicine and routine follow-up care.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 550, duration: '20 min', note: 'Bone, joint and sports injury concerns.' },
        { id: 'nephro-consult', name: 'Nephrology consultation', dept: 'Nephrology', fee: 600, duration: '20 min', note: 'Kidney health reviews and report discussion.' },
        { id: 'dental-consult', name: 'Dental consultation', dept: 'Dental', fee: 400, duration: '20 min', note: 'Examination and treatment plan.' },
        { id: 'lab-review', name: 'Diagnostic lab review', dept: 'Diagnostics', fee: 350, duration: '15 min', note: 'Review of lab reports; tests quoted separately.' }
      ]
    },
    {
      id: 'rxdx-rr-nagar', name: 'RxDx Clinics, RR Nagar', short: 'RxDx RR Nagar', prefix: 'RX', monogram: 'RX',
      type: 'Multispeciality clinic', area: 'RR Nagar',
      address: 'Thanushree Sannidhi, Ground Floor, Pattanagere, RR Nagar, Bengaluru 560098',
      coords: [12.9223, 77.5143], rating: 4.7, reviews: 198, fee: 600, open: true, hours: 'Mon–Sat · 8 AM – 8 PM; Sun · 8 AM – 4 PM',
      phone: '+91 90140 91111', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://rxdx.in/rxdx-clinic-rajarajeshwari-nagar/', sourceName: 'RxDx Clinics',
      departments: ['General Medicine', 'Cardiology', 'Dermatology', 'Paediatrics', 'Orthopaedics', 'Urology', 'Diagnostics'],
      tags: ['Multispeciality clinic', 'Family medicine', 'Diagnostics', 'Paediatrics', 'Cardiology'],
      about: 'A neighbourhood multispeciality clinic in Pattanagere, Rajarajeshwari Nagar, with OPD consultations, diagnostics, a pharmacy and home healthcare. Publicly listed consultants cover family medicine, cardiology, dermatology, paediatrics, orthopaedics and urology.',
      doctors: [
        { id: 'kr-sunil-kumar', name: 'Dr. K R Sunil Kumar', dept: 'Cardiology', qualification: 'Consultant – Cardiology', next: 'Today, 10:00 AM', initials: 'SK', tone: 'coral' },
        { id: 'sachin-angadi', name: 'Dr. Sachin P Angadi', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics & Sports Medicine', next: 'Today, 10:45 AM', initials: 'SA', tone: 'blue' },
        { id: 'manisha-v', name: 'Dr. Manisha V', dept: 'Dermatology', qualification: 'Consultant – Dermatology', next: 'Today, 11:30 AM', initials: 'MV', tone: 'gold' },
        { id: 'sushmitha-sk', name: 'Dr. Sushmitha S K', dept: 'Paediatrics', qualification: 'Consultant – Paediatrics', next: 'Today, 12:00 PM', initials: 'SS', tone: 'teal' },
        { id: 'akshatha-n', name: 'Dr. Akshatha N', dept: 'General Medicine', qualification: 'Consultant – Family Medicine', next: 'Today, 12:30 PM', initials: 'AN', tone: 'teal' },
        { id: 'chaithanya-j', name: 'Dr. Chaithanya J', dept: 'Urology', qualification: 'Consultant – Urology', next: 'Today, 1:00 PM', initials: 'CJ', tone: 'blue' }
      ],
      services: [
        { id: 'gm-consult', name: 'Family medicine consultation', dept: 'General Medicine', fee: 600, duration: '20 min', note: 'General health, fever and routine reviews.' },
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 700, duration: '20 min', note: 'Heart health and follow-up care.' },
        { id: 'derm-consult', name: 'Dermatology consultation', dept: 'Dermatology', fee: 650, duration: '20 min', note: 'Skin, hair and nail concerns.' },
        { id: 'child-consult', name: 'Paediatric consultation', dept: 'Paediatrics', fee: 600, duration: '20 min', note: 'Child health checks and common illnesses.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 700, duration: '20 min', note: 'Joint pain, sports injury and mobility.' },
        { id: 'xray', name: 'Digital X-ray', dept: 'Diagnostics', fee: 450, duration: '15 min', note: 'Single view with radiologist report.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 300, duration: '15 min', note: 'Resting ECG with report.' }
      ]
    },
    {
      id: 'bgs-kengeri', name: 'Gleneagles BGS Hospital, Kengeri', short: 'BGS Kengeri', prefix: 'BG', monogram: 'BG',
      type: 'Multispeciality hospital', area: 'Kengeri',
      address: '67, Uttarahalli Main Road, Sunkalpalya, Bengaluru 560060',
      coords: [12.903, 77.4975], rating: 4.7, reviews: 1048, fee: 800, open: true, hours: 'Open 24 hours',
      phone: '+91 92402 65553', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.gleneagleshospitals.co.in/bengaluru/kengeri', sourceName: 'Gleneagles Hospitals',
      departments: ['Cardiology', 'Nephrology', 'Urology'],
      tags: ['Multispeciality hospital', 'Cardiac sciences', 'Nephrology', 'Urology'],
      about: 'Gleneagles BGS Hospital on Uttarahalli Main Road, Kengeri, near RR Nagar and Uttarahalli. The hospital lists 24/7 emergency care and publicly listed consultants in cardiology, nephrology and urology.',
      doctors: [
        { id: 'bgs-ravindranath-reddy', name: 'Dr. Ravindranath Reddy D R', dept: 'Cardiology', qualification: 'Senior Consultant – Cardiology', next: 'Today, 10:30 AM', initials: 'RR', tone: 'coral' },
        { id: 'bgs-anil-kumar', name: 'Dr. Anil Kumar B T', dept: 'Nephrology', qualification: 'Senior Consultant & Unit Head – Nephrology', next: 'Today, 11:15 AM', initials: 'AK', tone: 'teal' },
        { id: 'bgs-narendra-s', name: 'Dr. Narendra S', dept: 'Urology', qualification: 'Senior Consultant – Urology', next: 'Today, 12:00 PM', initials: 'NS', tone: 'blue' }
      ],
      services: [
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 800, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 350, duration: '15 min', note: 'Resting ECG with report.' },
        { id: 'nephro-consult', name: 'Nephrology consultation', dept: 'Nephrology', fee: 900, duration: '20 min', note: 'Kidney health reviews and follow-up care.' },
        { id: 'urology-consult', name: 'Urology consultation', dept: 'Urology', fee: 850, duration: '20 min', note: 'Urinary, prostate and kidney-related concerns.' }
      ]
    },
    {
      id: 'atreum-rr-nagar', name: 'Atreum Speciality Hospital, RR Nagar', short: 'Atreum RR Nagar', prefix: 'AT', monogram: 'AT',
      type: 'Speciality hospital', area: 'RR Nagar',
      address: 'Ideal Homes Layout, Kenchenhalli, Rajarajeshwari Nagar, Bengaluru 560098',
      coords: [12.9215, 77.5128], rating: 4.6, reviews: 412, fee: 600, open: true, hours: 'Open 24 hours',
      phone: '+91 96069 70542', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.atreumhospital.com/', sourceName: 'Atreum Hospitals',
      departments: ['General Medicine', 'Dermatology', 'Paediatrics', 'Orthopaedics', 'Urology', 'Nephrology', 'Diagnostics'],
      tags: ['Speciality hospital', '24/7 emergency', 'Orthopaedics', 'Radiology'],
      about: 'Atreum Speciality Hospital in Ideal Homes Layout, Kenchenhalli, Rajarajeshwari Nagar. Its public doctor listings cover general medicine, dermatology, paediatrics, orthopaedics, urology, nephrology and radiology, with 24/7 emergency services.',
      doctors: [
        { id: 'atreum-shashi-kumar', name: 'Dr. Shashi Kumar N', dept: 'General Medicine', qualification: 'Senior Consultant – General Physician', next: 'Today, 10:30 AM', initials: 'SK', tone: 'teal' },
        { id: 'atreum-bhanu-prakash', name: 'Dr. Bhanu Prakash', dept: 'Dermatology', qualification: 'Senior Consultant – Dermatology', next: 'Today, 11:15 AM', initials: 'BP', tone: 'gold' },
        { id: 'atreum-vivekananda', name: 'Dr. Vivekananda M S', dept: 'Paediatrics', qualification: 'Consultant – Paediatrics', next: 'Today, 12:00 PM', initials: 'VS', tone: 'blue' },
        { id: 'atreum-chethan-kumar', name: 'Dr. Chethan Kumar P', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 12:30 PM', initials: 'CP', tone: 'coral' },
        { id: 'atreum-amith-b', name: 'Dr. Amith B', dept: 'Urology', qualification: 'Consultant – Urology', next: 'Today, 1:00 PM', initials: 'AB', tone: 'teal' },
        { id: 'atreum-ravi-kiran', name: 'Dr. Ravi Kiran', dept: 'Nephrology', qualification: 'Consultant – Nephrology', next: 'Today, 1:30 PM', initials: 'RK', tone: 'blue' },
        { id: 'atreum-nandish-hr', name: 'Dr. Nandish H R', dept: 'Diagnostics', qualification: 'Senior Consultant – Radiology', next: 'Today, 2:00 PM', initials: 'NR', tone: 'gold' }
      ],
      services: [
        { id: 'gm-consult', name: 'General medicine consultation', dept: 'General Medicine', fee: 600, duration: '20 min', note: 'Adult medicine, fever and routine reviews.' },
        { id: 'derm-consult', name: 'Dermatology consultation', dept: 'Dermatology', fee: 650, duration: '20 min', note: 'Skin, hair and nail concerns.' },
        { id: 'child-consult', name: 'Paediatric consultation', dept: 'Paediatrics', fee: 600, duration: '20 min', note: 'Child health checks and common illnesses.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 700, duration: '20 min', note: 'Bone, joint and mobility concerns.' },
        { id: 'urology-consult', name: 'Urology consultation', dept: 'Urology', fee: 750, duration: '20 min', note: 'Urinary and prostate-related concerns.' },
        { id: 'nephro-consult', name: 'Nephrology consultation', dept: 'Nephrology', fee: 700, duration: '20 min', note: 'Kidney health reviews and follow-up care.' },
        { id: 'xray', name: 'Digital X-ray', dept: 'Diagnostics', fee: 450, duration: '15 min', note: 'Single view with radiologist report.' }
      ]
    },
    {
      id: 'rashtrotthana-rr-nagar', name: 'Jayadev Memorial Rashtrotthana Hospital & Research Centre', short: 'Rashtrotthana Hospital', prefix: 'RH', monogram: 'RH',
      type: 'Multispeciality hospital', area: 'RR Nagar',
      address: 'Rajarajeshwari Nagar, BEML 5th Stage, Bengaluru 560098',
      coords: [12.9148, 77.5098], rating: 4.6, reviews: 358, fee: 600, open: true, hours: 'Open 24 hours',
      phone: '+91 80 3523 9999', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.rashtrotthanahospital.com/', sourceName: 'Rashtrotthana Hospital',
      departments: ['General Medicine', 'Cardiology', 'Dermatology', 'Paediatrics', 'Orthopaedics', 'Nephrology', 'Urology'],
      tags: ['Multispeciality hospital', 'Integrated care', 'Cardiology', 'Orthopaedics'],
      about: 'Jayadev Memorial Rashtrotthana Hospital & Research Centre in BEML 5th Stage, Rajarajeshwari Nagar. Rashtrotthana lists integrated multispeciality care with publicly listed consultants in internal medicine, cardiology, dermatology, paediatrics, orthopaedics and nephrology.',
      doctors: [
        { id: 'rashtrotthana-krishnamurthy', name: 'Dr. H. M. Krishnamurthy', dept: 'General Medicine', qualification: 'Consultant – Internal Medicine', next: 'Today, 10:30 AM', initials: 'HK', tone: 'teal' },
        { id: 'rashtrotthana-suhas-raj', name: 'Dr. Suhas Raj S', dept: 'Cardiology', qualification: 'Consultant – Cardiology', next: 'Today, 11:15 AM', initials: 'SR', tone: 'coral' },
        { id: 'rashtrotthana-meena-hb', name: 'Dr. Meena H. B', dept: 'Dermatology', qualification: 'Consultant – Dermatology', next: 'Today, 12:00 PM', initials: 'MB', tone: 'gold' },
        { id: 'rashtrotthana-dhanyatha', name: 'Dr. Dhanyatha Muninarayan', dept: 'Paediatrics', qualification: 'Consultant – Paediatrics', next: 'Today, 12:30 PM', initials: 'DM', tone: 'blue' },
        { id: 'rashtrotthana-mahesh-kulkarni', name: 'Dr. Mahesh Kulkarni', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 1:00 PM', initials: 'MK', tone: 'teal' },
        { id: 'rashtrotthana-nithin-j', name: 'Dr. Nithin J', dept: 'Nephrology', qualification: 'Consultant – Nephrology', next: 'Today, 1:30 PM', initials: 'NJ', tone: 'blue' }
      ],
      services: [
        { id: 'gm-consult', name: 'Internal medicine consultation', dept: 'General Medicine', fee: 600, duration: '20 min', note: 'Adult medicine and routine follow-up care.' },
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 700, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 300, duration: '15 min', note: 'Resting ECG with report.' },
        { id: 'derm-consult', name: 'Dermatology consultation', dept: 'Dermatology', fee: 650, duration: '20 min', note: 'Skin, hair and nail concerns.' },
        { id: 'child-consult', name: 'Paediatric consultation', dept: 'Paediatrics', fee: 600, duration: '20 min', note: 'Child health checks and common illnesses.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 700, duration: '20 min', note: 'Bone, joint and mobility concerns.' },
        { id: 'nephro-consult', name: 'Nephrology consultation', dept: 'Nephrology', fee: 750, duration: '20 min', note: 'Kidney health reviews and follow-up care.' }
      ]
    },
    {
      id: 'rrmch-kambipura', name: 'RajaRajeswari Medical College & Hospital', short: 'RRMCH Hospital', prefix: 'RM', monogram: 'RM',
      type: 'Teaching hospital', area: 'Kengeri',
      address: '#202, Kambipura, Mysore Road, Bengaluru 560074',
      coords: [12.906, 77.488], rating: 4.5, reviews: 690, fee: 350, open: true, hours: 'Open 24 hours',
      phone: '1800 4250 2222', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://hospital.rrmch.org/', sourceName: 'RajaRajeswari Medical College & Hospital',
      departments: ['General Medicine', 'Cardiology', 'Orthopaedics', 'Paediatrics'],
      tags: ['Teaching hospital', '24-hour services', 'Cardiology', 'Paediatrics'],
      about: 'RajaRajeswari Medical College & Hospital (RRMCH) on Mysore Road at Kambipura, near RR Nagar and Kengeri. The teaching hospital lists general medicine, cardiology, orthopaedics and paediatrics, with 24-hour services.',
      doctors: [
        { id: 'rrmch-prakash', name: 'Dr. K. G. Prakash', dept: 'General Medicine', qualification: 'Professor & HOD – General Medicine', next: 'Today, 10:30 AM', initials: 'KP', tone: 'teal' },
        { id: 'rrmch-raghu', name: 'Dr. T. R. Raghu', dept: 'Cardiology', qualification: 'Professor & HOD – Cardiology', next: 'Today, 11:15 AM', initials: 'TR', tone: 'coral' },
        { id: 'rrmch-gopinath', name: 'Dr. K. M. Gopinath', dept: 'Orthopaedics', qualification: 'Professor & HOD – Orthopaedics', next: 'Today, 12:00 PM', initials: 'KG', tone: 'blue' },
        { id: 'rrmch-rajanish', name: 'Dr. Rajanish K. V', dept: 'Paediatrics', qualification: 'Professor & HOD – Paediatrics', next: 'Today, 12:30 PM', initials: 'RK', tone: 'gold' }
      ],
      services: [
        { id: 'gm-consult', name: 'General medicine consultation', dept: 'General Medicine', fee: 350, duration: '20 min', note: 'Adult medicine and routine follow-up care.' },
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 500, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 250, duration: '15 min', note: 'Resting ECG with report.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 450, duration: '20 min', note: 'Bone, joint and mobility concerns.' },
        { id: 'child-consult', name: 'Paediatric consultation', dept: 'Paediatrics', fee: 350, duration: '20 min', note: 'Child health checks and common illnesses.' }
      ]
    },
    {
      id: 'manipal-whitefield', name: 'Manipal Hospital Whitefield', short: 'Manipal Whitefield', prefix: 'MW', monogram: 'MW',
      type: 'Multispeciality hospital', area: 'Whitefield',
      address: 'ITPL Main Road, opposite Prestige Shantiniketan, Whitefield, Bengaluru 560066',
      coords: [12.9698, 77.7500], rating: 4.6, reviews: 1012, fee: 800, open: true, hours: 'Open 24 hours',
      phone: '+91 80 2222 1111', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.manipalhospitals.com/whitefield/', sourceName: 'Manipal Hospitals',
      departments: ['Cardiology', 'Orthopaedics'],
      tags: ['Multispeciality hospital', 'Cardiology', 'Electrophysiology', 'Orthopaedics'],
      about: 'A Manipal Hospitals multispeciality hospital on ITPL Main Road, Whitefield, opposite Prestige Shantiniketan. Publicly listed consultants include cardiology, electrophysiology and orthopaedics.',
      doctors: [
        { id: 'sandesh-prabhu', name: 'Dr. Sandesh Prabhu', dept: 'Cardiology', qualification: 'Consultant – Cardiology & Electrophysiology', next: 'Today, 10:30 AM', initials: 'SP', tone: 'coral' },
        { id: 'pradeep-haranahalli', name: 'Dr. Pradeep Haranahalli', dept: 'Cardiology', qualification: 'Consultant – Interventional Cardiology', next: 'Today, 11:15 AM', initials: 'PH', tone: 'blue' },
        { id: 'girish-ba', name: 'Dr. Girish B.A', dept: 'Orthopaedics', qualification: 'Consultant Orthopaedic Surgeon', next: 'Today, 12:00 PM', initials: 'GB', tone: 'teal' }
      ],
      services: [
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 800, duration: '20 min', note: 'Heart health, rhythm and blood pressure reviews.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 350, duration: '15 min', note: 'Resting ECG with same-day report.' },
        { id: 'echo', name: 'Echocardiography', dept: 'Cardiology', fee: 1800, duration: '30 min', note: 'Ultrasound imaging of heart function.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 800, duration: '20 min', note: 'Joint, spine and sports injury concerns.' }
      ]
    },
    {
      id: 'manipal-ecity', name: 'Manipal Hospital Electronic City', short: 'Manipal Electronic City', prefix: 'ME', monogram: 'ME',
      type: 'Multispeciality hospital', area: 'Electronic City',
      address: 'Neeladri Road, Electronics City Phase 1, Doddathoguru, Bengaluru 560100',
      coords: [12.8452, 77.6602], rating: 4.6, reviews: 476, fee: 700, open: true, hours: 'Open 24 hours',
      phone: '+91 80 2222 1111', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.manipalhospitals.com/electronicscity/', sourceName: 'Manipal Hospitals',
      departments: ['Cardiology', 'Orthopaedics'],
      tags: ['Multispeciality hospital', 'Cardiology', 'Orthopaedics', 'Joint replacement'],
      about: 'A Manipal Hospitals multispeciality hospital on Neeladri Road, Electronics City Phase 1. Publicly listed consultants include interventional cardiology and orthopaedics.',
      doctors: [
        { id: 'hrishikesh-vemula', name: 'Dr. Hrishikesh Vemula', dept: 'Cardiology', qualification: 'Consultant – Interventional Cardiology', next: 'Today, 10:30 AM', initials: 'HV', tone: 'blue' },
        { id: 'naveen-kumar-lv', name: 'Dr. Naveen Kumar L.V.', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 11:15 AM', initials: 'NK', tone: 'teal' },
        { id: 'sumanth-l', name: 'Dr. Sumanth L', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 12:00 PM', initials: 'SL', tone: 'gold' }
      ],
      services: [
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 700, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 300, duration: '15 min', note: 'Resting ECG with report.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 700, duration: '20 min', note: 'Joint pain, injury and mobility concerns.' },
        { id: 'joint-review', name: 'Joint replacement review', dept: 'Orthopaedics', fee: 800, duration: '25 min', note: 'Surgical opinion and post-operative follow-up.' }
      ]
    },
    {
      id: 'sparsh-yelahanka', name: 'SPARSH Hospital, Yelahanka', short: 'SPARSH Yelahanka', prefix: 'SY', monogram: 'SY',
      type: 'Multispeciality hospital', area: 'Yelahanka',
      address: 'No. 1474/138, International Airport Road, Kogilu Cross, Yelahanka, Bengaluru 560064',
      coords: [13.1007, 77.5963], rating: 4.5, reviews: 312, fee: 700, open: true, hours: 'Open 24 hours',
      phone: '+91 80 6591 8375', accent: '#1C1917', soft: '#EFEAE2',
      website: 'https://www.sparshhospital.com/hospitals/sparsh-hospital-yelahanka/', sourceName: 'SPARSH Hospital',
      departments: ['Cardiology', 'Orthopaedics', 'Diagnostics', 'Dental'],
      tags: ['Multispeciality hospital', 'Cardiac sciences', 'Orthopaedics', 'Dentistry'],
      about: 'A SPARSH Hospital multispeciality hospital on International Airport Road at Kogilu Cross, Yelahanka. Publicly listed consultants include cardiac sciences, orthopaedics, radiology and dentistry.',
      doctors: [
        { id: 'akshay-kumar-singh', name: 'Dr. Akshay Kumar Singh', dept: 'Cardiology', qualification: 'Consultant – Cardiac Sciences', next: 'Today, 10:30 AM', initials: 'AK', tone: 'coral' },
        { id: 'chetan-dojode', name: 'Dr. Chetan M Dojode', dept: 'Orthopaedics', qualification: 'Consultant – Orthopaedics', next: 'Today, 11:15 AM', initials: 'CD', tone: 'blue' },
        { id: 'ashwini-p', name: 'Dr. Ashwini P', dept: 'Diagnostics', qualification: 'Consultant – Radiology', next: 'Today, 12:00 PM', initials: 'AP', tone: 'teal' },
        { id: 'bhargav-kh', name: 'Dr. Bhargav K H', dept: 'Dental', qualification: 'Consultant – Dentistry', next: 'Today, 12:30 PM', initials: 'BH', tone: 'gold' }
      ],
      services: [
        { id: 'cardio-consult', name: 'Cardiology consultation', dept: 'Cardiology', fee: 700, duration: '20 min', note: 'Heart health reviews and follow-up care.' },
        { id: 'ecg', name: 'ECG', dept: 'Cardiology', fee: 350, duration: '15 min', note: 'Resting ECG with report.' },
        { id: 'ortho-consult', name: 'Orthopaedic consultation', dept: 'Orthopaedics', fee: 750, duration: '20 min', note: 'Bone, joint and mobility concerns.' },
        { id: 'xray', name: 'Digital X-ray', dept: 'Diagnostics', fee: 450, duration: '15 min', note: 'Single view with radiologist report.' },
        { id: 'dental-consult', name: 'Dental consultation', dept: 'Dental', fee: 500, duration: '20 min', note: 'Exam and treatment plan; procedures quoted separately.' }
      ]
    }
  ];

  const PHARMACIES = [
    {
      id: 'apollo-indiranagar', name: 'Apollo Pharmacy Indiranagar', area: 'Indiranagar',
      address: 'No. 119, Ground Floor, 1st Stage, 10th Cross, Indiranagar, Bengaluru 560038',
      coords: [12.9719, 77.6412], phone: '+91 80 4107 7184', hours: '9:00 AM – 11:00 PM, daily',
      website: 'https://www.apollopharmacy.in/medical-stores/bangalore/apollo_pharmacy_indira_nagar_bangalore-15905', sourceName: 'Apollo Pharmacy'
    },
    {
      id: 'medplus-jayanagar', name: 'MedPlus Jayanagar 4th T Block', area: 'Jayanagar',
      address: '44, near Pai Vijay Hall, 33rd Cross, 11th Main, Jayanagar 4th T Block, Bengaluru 560041',
      coords: [12.9308, 77.5838], phone: '+91 80 2296 0747', hours: 'Call to confirm timings',
      website: 'https://www.medplusindia.com/', sourceName: 'MedPlus'
    },
    {
      id: 'apollo-rajajinagar', name: 'Apollo Pharmacy Rajajinagar', area: 'Rajajinagar',
      address: '#665, 19th Main, 21st Cross, 2nd Block, Rajajinagar, Bengaluru 560010',
      coords: [12.9916, 77.5540], phone: '+91 80 2295 7425', hours: '9:00 AM – 11:00 PM, daily',
      website: 'https://www.apollopharmacy.in/medical-stores/bangalore/apollo_pharmacy_rajaji_nagar-14684', sourceName: 'Apollo Pharmacy'
    },
    {
      id: 'fortis-healthworld-rr-nagar', name: 'Fortis Healthworld, RR Nagar', area: 'RR Nagar',
      address: 'A&B, 12th Cross Road, Ideal Homes Township, RR Nagar, Bengaluru 560098',
      coords: [12.9272, 77.5180], phone: '+91 80 2295 6235', hours: 'Call to confirm timings',
      website: 'https://www.fortishealthcare.com/', sourceName: 'Fortis Healthworld'
    },
    {
      id: 'medplus-kenchenahalli-rr-nagar', name: 'MedPlus, Kenchenahalli Road', area: 'RR Nagar',
      address: 'Kenchenahalli Main Road, BEML Layout 5th Stage, RR Nagar, Bengaluru 560098',
      coords: [12.9195, 77.5111], phone: '+91 63668 21052', hours: 'Closes 11:00 PM · call to confirm',
      website: mapsSearchUrl('MedPlus Kenchenahalli Road', 'RR Nagar Bengaluru'), sourceName: 'Google Maps listing'
    },
    {
      id: 'apollo-beml-rr-nagar', name: 'Apollo Pharmacy, BEML Layout', area: 'RR Nagar',
      address: 'No. 1589, Kenchenahalli Road, BEML Layout, RR Nagar, Bengaluru 560098',
      coords: [12.9188, 77.5124], phone: '079 4284 5394', hours: 'Call to confirm timings',
      website: 'https://www.apollopharmacy.in/', sourceName: 'Apollo Pharmacy'
    },
    {
      id: 'aster-rr-nagar', name: 'Aster Pharmacy, RR Nagar', area: 'RR Nagar',
      address: 'Sai Lotus, BEML Main Road, RR Nagar, Bengaluru 560098',
      coords: [12.9214, 77.5102], phone: '+91 80711 77922', hours: 'Call to confirm timings',
      website: mapsSearchUrl('Aster Pharmacy Rajarajeshwari Nagar', 'Bengaluru'), sourceName: 'Google Maps listing'
    },
    {
      id: 'vinayaka-medicals-rr-nagar', name: 'Vinayaka Medicals', area: 'RR Nagar',
      address: 'No. 89, Kempegowda Road, RR Nagar, Bengaluru 560098',
      coords: [12.9289, 77.5193], phone: '+91 91640 73693', hours: 'Call to confirm timings',
      website: mapsSearchUrl('Vinayaka Medicals Kempegowda Road', 'RR Nagar Bengaluru'), sourceName: 'Google Maps listing'
    },
    {
      id: 'apollo-ideal-homes-rr-nagar', name: 'Apollo Pharmacy, RR Nagar (Ideal Homes)', area: 'RR Nagar',
      address: 'No. 416/285C, Ground Floor, 1st Phase, HBCS Ltd, Ideal Homes Layout, Rajarajeshwari Nagar, Bengaluru 560098',
      coords: [12.9265, 77.5188], phone: '+91 80 4091 7716', hours: '9:00 AM – 11:00 PM, daily',
      website: 'https://www.apollopharmacy.in/medical-stores/bangalore/apollo_pharmacy_rr_nagar-15835', sourceName: 'Apollo Pharmacy'
    },
    {
      id: 'apollo-rr-nagar-2', name: 'Apollo Pharmacy, RR Nagar 2 (BEML 4th Stage)', area: 'RR Nagar',
      address: 'No. 2181/877, Ground Floor, BEML, 4th Stage, Halagevaderahalli, Rajarajeshwari Nagar, Bengaluru 560098',
      coords: [12.9165, 77.5105], phone: '+91 80 2295 1510', hours: '9:00 AM – 11:00 PM, daily',
      website: 'https://www.apollopharmacy.in/medical-stores/bangalore/apollo_pharmacy_rr_nagar_2-15862', sourceName: 'Apollo Pharmacy'
    }
  ];

  const QUEUE_SEED = {
    'manipal-indiranagar': { serving: 24, lastIssued: 28, avgMin: 6, servedToday: 23 },
    'st-johns-koramangala': { serving: 11, lastIssued: 14, avgMin: 9, servedToday: 18 },
    'narayana-hsr': { serving: 6, lastIssued: 8, avgMin: 5, servedToday: 14 },
    'sagar-jayanagar': { serving: 17, lastIssued: 20, avgMin: 7, servedToday: 26 },
    'manipal-malleshwaram': { serving: 9, lastIssued: 12, avgMin: 8, servedToday: 19 },
    'fortis-rajajinagar': { serving: 4, lastIssued: 6, avgMin: 8, servedToday: 11 },
    'sparsh-rr-nagar': { serving: 13, lastIssued: 16, avgMin: 7, servedToday: 21 },
    'pathway-rr-nagar': { serving: 8, lastIssued: 11, avgMin: 8, servedToday: 16 },
    'anugraha-rr-nagar': { serving: 4, lastIssued: 6, avgMin: 10, servedToday: 9 },
    'rxdx-rr-nagar': { serving: 7, lastIssued: 9, avgMin: 9, servedToday: 12 },
    'bgs-kengeri': { serving: 18, lastIssued: 21, avgMin: 8, servedToday: 31 },
    'atreum-rr-nagar': { serving: 9, lastIssued: 12, avgMin: 8, servedToday: 17 },
    'rashtrotthana-rr-nagar': { serving: 14, lastIssued: 18, avgMin: 7, servedToday: 24 },
    'rrmch-kambipura': { serving: 22, lastIssued: 27, avgMin: 9, servedToday: 38 },
    'manipal-whitefield': { serving: 21, lastIssued: 24, avgMin: 6, servedToday: 33 },
    'manipal-ecity': { serving: 3, lastIssued: 5, avgMin: 7, servedToday: 9 },
    'sparsh-yelahanka': { serving: 7, lastIssued: 9, avgMin: 6, servedToday: 13 }
  };

  const PRIMARY_CLINIC_ID = 'sparsh-rr-nagar';
  const DEFAULT_LOCATION = 'RR Nagar';
  const STORAGE_KEY = 'queueqr:v4';
  const CHANNEL_NAME = 'queueqr-sync';
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel(CHANNEL_NAME) : null;

  // ---------- location helpers ----------
  function currentLocation() {
    return LOCATIONS.find((l) => l.name === state.location) || LOCATIONS.find((l) => l.name === DEFAULT_LOCATION) || LOCATIONS[0];
  }

  function haversineKm(from, to) {
    const rad = (deg) => (deg * Math.PI) / 180;
    const dLat = rad(to[0] - from[0]);
    const dLon = rad(to[1] - from[1]);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(from[0])) * Math.cos(rad(to[0])) * Math.sin(dLon / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(a));
  }

  function facilityDistance(facility) {
    if (state.location === 'All Bengaluru' || !facility.coords) return null;
    return haversineKm(currentLocation().coords, facility.coords);
  }

  function formatDistance(km) {
    if (km == null) return 'Bengaluru';
    if (km < 1) return Math.max(100, Math.round((km * 1000) / 100) * 100) + ' m';
    return km.toFixed(1) + ' km';
  }

  // Selected area first, plus facilities within ~6 km of its centre.
  function inAreaScope(facility) {
    if (state.location === 'All Bengaluru') return true;
    if (facility.area === state.location) return true;
    const km = facilityDistance(facility);
    return km != null && km <= 6;
  }

  function areaLabel() {
    return state.location === 'All Bengaluru' ? 'across Bengaluru' : 'near ' + state.location;
  }

  function areaRank(facility) {
    if (state.location === 'All Bengaluru' || facility.area === state.location) return 0;
    return 1;
  }

  function scopedPharmacies() {
    return PHARMACIES.filter(inAreaScope).sort((a, b) => {
      const rank = areaRank(a) - areaRank(b);
      if (rank !== 0) return rank;
      return (facilityDistance(a) ?? 0) - (facilityDistance(b) ?? 0);
    });
  }

  const mapsLink = (facility, label = 'Directions', cls = 'map-link') =>
    `<a class="${cls}" href="${mapsDirectionsUrl(facility.name, facility.address)}" target="_blank" rel="noopener">${icon('navigation')} ${label}</a>`;

  const PUBLIC_DATA_NOTE = 'Hospital and pharmacy names, addresses, phone numbers and doctor listings come from public sources. Fees, ratings, availability, wait times and queue positions are simulated for this student prototype.';
  const listingChip = (label = 'Public listing') => `<span class="listing-chip">${icon('info')} ${label}</span>`;
  const sourceLink = (facility, cls = 'source-link') =>
    `<a class="${cls}" href="${facility.website}" target="_blank" rel="noopener">${icon('external')} Source: ${esc(facility.sourceName)}</a>`;

  function resultsHeading() {
    const area = areaLabel();
    const query = homeFilters.q.trim();
    if (query) return `Results for \u201c${query}\u201d`;
    if (homeFilters.dept !== 'All') return `${homeFilters.dept} ${area}`;
    return `Hospitals & clinics ${area}`;
  }

  function locationCounts(name) {
    if (name === 'All Bengaluru') return { clinics: CLINICS.length, pharmacies: PHARMACIES.length };
    const area = LOCATIONS.find((l) => l.name === name);
    const near = (facility) => facility.area === name || (area && facility.coords && haversineKm(area.coords, facility.coords) <= 6);
    return { clinics: CLINICS.filter(near).length, pharmacies: PHARMACIES.filter(near).length };
  }

  // ---------- state ----------
  function getClinic(id) { return CLINICS.find((c) => c.id === id); }
  function getDepartment(name) { return DEPARTMENTS.find((d) => d.name === name); }

  function makeSeedBooking(token, patientName, serviceId, doctorId, minsAgo, ref) {
    const clinic = getClinic(PRIMARY_CLINIC_ID);
    const service = clinic.services.find((s) => s.id === serviceId) || clinic.services[0];
    const doctor = clinic.doctors.find((d) => d.id === doctorId) || clinic.doctors[0];
    return {
      id: 'seed-queue-' + token, ref, clinicId: clinic.id, clinicName: clinic.name,
      area: clinic.area, serviceId: service.id, serviceName: service.name,
      doctorId: doctor.id, doctorName: doctor.name, mode: 'queue',
      token, tokenLabel: clinic.prefix + '-' + token, fee: service.fee,
      patientName, phone: '', createdAt: Date.now() - minsAgo * 60000,
      aheadAtBooking: Math.max(0, token - QUEUE_SEED[clinic.id].serving - 1),
      remind: false, status: 'waiting', mine: false, source: 'walk-in', slotDate: null, slotTime: null
    };
  }

  function defaultState() {
    const queues = {};
    CLINICS.forEach((c) => {
      queues[c.id] = { ...QUEUE_SEED[c.id], paused: false, updatedAt: Date.now() };
    });
    const bookings = [
      makeSeedBooking(13, 'Ananya Rao', 'gm-consult', 'hemanth-hp', 54, 'QQ-4K7P'),
      makeSeedBooking(14, 'Vikram Shetty', 'cardio-consult', 'ashwini-pasarad', 39, 'QQ-9M2C'),
      makeSeedBooking(15, 'Meera Iyer', 'ortho-consult', 'chandrashekara-cm', 24, 'QQ-6T8R'),
      makeSeedBooking(16, 'Rahul Menon', 'gm-consult', 'hemanth-hp', 9, 'QQ-2H5N')
    ];
    const primary = getClinic(PRIMARY_CLINIC_ID);
    const today = todayISO();
    const seedSlots = [
      { id: 'seed-slot-1', ref: 'QQ-7K2M', name: 'Ritika Shah', serviceId: 'gm-consult', doctorId: 'hemanth-hp', time: '10:30 AM' },
      { id: 'seed-slot-2', ref: 'QQ-3P9D', name: 'Karan Gupta', serviceId: 'cardio-consult', doctorId: 'ashwini-pasarad', time: '4:30 PM' }
    ];
    seedSlots.forEach((slot) => {
      const service = primary.services.find((s) => s.id === slot.serviceId);
      const doctor = primary.doctors.find((d) => d.id === slot.doctorId);
      bookings.push({
        id: slot.id, ref: slot.ref, clinicId: primary.id, clinicName: primary.name, area: primary.area,
        serviceId: service.id, serviceName: service.name, doctorId: doctor.id, doctorName: doctor.name,
        mode: 'slot', token: null, tokenLabel: null, fee: service.fee,
        patientName: slot.name, phone: '', createdAt: Date.now() - 86400000,
        aheadAtBooking: null, remind: true, status: 'confirmed', mine: false,
        source: 'online', slotDate: today, slotTime: slot.time
      });
    });
    return { version: 4, location: DEFAULT_LOCATION, profile: { name: '', phone: '' }, queues, bookings };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.version === 4 && parsed.queues && Array.isArray(parsed.bookings)) {
          CLINICS.forEach((c) => {
            if (!parsed.queues[c.id]) parsed.queues[c.id] = { ...QUEUE_SEED[c.id], paused: false, updatedAt: Date.now() };
            const q = parsed.queues[c.id];
            if (typeof q.paused !== 'boolean') q.paused = false;
            if (!q.avgMin) q.avgMin = QUEUE_SEED[c.id].avgMin;
            if (!q.updatedAt) q.updatedAt = Date.now();
          });
          if (!parsed.profile) parsed.profile = { name: '', phone: '' };
          if (!LOCATIONS.some((l) => l.name === parsed.location)) parsed.location = DEFAULT_LOCATION;
          return parsed;
        }
      }
    } catch (err) {
      console.warn('QueueQR: could not read saved state', err);
    }
    return defaultState();
  }

  let state = loadState();
  try {
    if (!localStorage.getItem(STORAGE_KEY)) localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) { /* storage may be unavailable; the prototype still works in memory */ }

  function persist(broadcast = true) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { console.warn('QueueQR: could not save state', err); }
    if (broadcast && channel) channel.postMessage({ type: 'sync' });
  }

  function getQueue(clinicId) {
    if (!state.queues[clinicId]) {
      state.queues[clinicId] = { ...QUEUE_SEED[clinicId], paused: false, updatedAt: Date.now() };
    }
    return state.queues[clinicId];
  }

  function queueAhead(clinicId) {
    const q = getQueue(clinicId);
    return Math.max(0, q.lastIssued - q.serving);
  }

  function queueWait(clinicId) {
    const q = getQueue(clinicId);
    return { minutes: queueAhead(clinicId) * q.avgMin, ahead: queueAhead(clinicId), paused: q.paused, q };
  }

  function waitShort(clinicId) {
    const w = queueWait(clinicId);
    if (w.paused) return 'Paused';
    if (w.minutes <= 4) return '<5 min';
    return '~' + w.minutes + ' min';
  }

  function liveStatus(booking) {
    if (booking.mode !== 'queue') return booking.status;
    if (booking.status === 'cancelled') return 'cancelled';
    const q = getQueue(booking.clinicId);
    if (booking.token > q.serving) return 'waiting';
    if (booking.token === q.serving) return 'serving';
    return 'done';
  }

  function statusMeta(booking) {
    if (booking.mode === 'slot') {
      if (booking.status === 'cancelled') return { label: 'Cancelled', cls: 'pill', key: 'cancelled' };
      return { label: 'Confirmed', cls: 'pill-blue', key: 'confirmed' };
    }
    const status = liveStatus(booking);
    if (status === 'cancelled') return { label: 'Cancelled', cls: 'pill', key: status };
    if (status === 'done') return { label: 'Completed', cls: 'pill-green', key: status };
    if (status === 'serving') return { label: 'Your turn', cls: 'pill-green', key: status };
    return { label: 'In queue', cls: 'pill-gold', key: status };
  }

  function isActiveBooking(booking) {
    if (booking.status === 'cancelled') return false;
    if (booking.mode === 'slot') return booking.status === 'confirmed';
    return ['waiting', 'serving'].includes(liveStatus(booking));
  }

  function activeBookingCount() {
    return state.bookings.filter((b) => b.mine && isActiveBooking(b)).length;
  }

  // ---------- shell ----------
  const brandMark = (cls = 'brand-mark') => `<svg class="${cls}" viewBox="0 0 40 40" aria-hidden="true" focusable="false"><rect x="1.8" y="1.8" width="36.4" height="36.4" rx="9" fill="none" stroke="currentColor" stroke-width="2.6"/><rect x="8" y="8" width="8" height="8" rx="1.6" fill="currentColor"/><rect x="24" y="8" width="8" height="8" rx="1.6" fill="currentColor"/><rect x="8" y="24" width="8" height="8" rx="1.6" fill="currentColor"/><rect x="24" y="24" width="4" height="4" rx="1" fill="#B54A21"/><rect x="30" y="30" width="3" height="3" rx="0.75" fill="#B54A21"/></svg>`;

  function headerHTML() {
    const count = activeBookingCount();
    return `<header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="#/" aria-label="QueueQR home">${brandMark()}<span>QueueQR</span></a>
        <nav class="nav-links" aria-label="Primary">
          <a class="nav-link" href="#/">Find care</a>
          <button class="nav-link" type="button" data-action="scroll-to" data-target="how-it-works">How it works</button>
          <a class="nav-link" href="#/provider">For clinics</a>
        </nav>
        <div class="header-actions">
          <button class="location-pill" type="button" data-action="open-location" aria-label="Change area. Current area: ${esc(state.location)}">${icon('map-pin')}<span class="loc-label">${esc(state.location)}</span>${icon('chevron-down', 'loc-caret')}</button>
          <a class="visits-link" href="#/visits">${icon('calendar')}<span class="label">My visits</span>${count ? `<span class="visits-count">${count}</span>` : ''}</a>
          <a class="btn btn-outline" href="#/provider">Clinic dashboard</a>
          ${themeToggleHTML()}
        </div>
      </div>
    </header>`;
  }

  function footerHTML() {
    return `<footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <a class="brand" href="#/">${brandMark()}<span>QueueQR</span></a>
            <p>Discover care nearby, join a live queue and arrive closer to your turn. A concept prototype for calmer clinic visits.</p>
          </div>
          <div class="footer-col">
            <h4>Find care</h4>
            <a href="#/">All specialties</a>
            <button type="button" data-action="pick-dept" data-dept="General Medicine">General medicine</button>
            <button type="button" data-action="pick-dept" data-dept="Dental">Dental</button>
            <button type="button" data-action="pick-dept" data-dept="Diagnostics">Diagnostics</button>
          </div>
          <div class="footer-col">
            <h4>Patients</h4>
            <a href="#/visits">My visits</a>
            <button type="button" data-action="scroll-to" data-target="how-it-works">How it works</button>
            <a href="#/provider">For clinics</a>
          </div>
          <div class="footer-col">
            <h4>Prototype</h4>
            <button type="button" data-action="info" data-message="QueueQR is a student prototype. Hospital and pharmacy names, addresses and doctor listings come from public sources. Fees, ratings, waits and bookings are simulated.">About this demo</button>
            <button type="button" data-action="info" data-message="Demo data stays in this browser's local storage. No personal information is sent anywhere.">Privacy note</button>
            <button type="button" data-action="reset-demo">Reset demo data</button>
          </div>
        </div>
        <div class="footer-bottom">
          <span>${icon('info', 'icon-sm')} Public facility data · simulated demo queues</span>
          <span><span class="live-dot"></span> Demo queue engine running locally</span>
          <span>© ${new Date().getFullYear()} QueueQR · Student prototype</span>
        </div>
      </div>
    </footer>`;
  }

  function pageShell(content, title) {
    if (title) document.title = title;
    return headerHTML() + '<main>' + content + '</main>' + footerHTML();
  }

  // ---------- home ----------
  const homeFilters = { q: '', dept: 'All', sort: 'recommended', openNow: false, affordable: false, shortWait: false };
  let pendingScroll = null;
  let flash = null;

  function filteredClinics() {
    const dist = (c) => facilityDistance(c) ?? Number.POSITIVE_INFINITY;
    let list = CLINICS.filter(inAreaScope);
    const query = homeFilters.q.trim().toLowerCase();
    if (query) {
      list = list.filter((c) => [c.name, c.area, c.type, ...c.departments, ...c.tags, ...c.doctors.map((d) => d.name)]
        .join(' ').toLowerCase().includes(query));
    }
    if (homeFilters.dept !== 'All') list = list.filter((c) => c.departments.includes(homeFilters.dept));
    if (homeFilters.openNow) list = list.filter((c) => c.open);
    if (homeFilters.affordable) list = list.filter((c) => c.fee <= 500);
    if (homeFilters.shortWait) list = list.filter((c) => {
      const w = queueWait(c.id);
      return !w.paused && w.minutes < 20;
    });
    if (homeFilters.sort === 'distance') list.sort((a, b) => dist(a) - dist(b));
    else if (homeFilters.sort === 'fee') list.sort((a, b) => a.fee - b.fee || dist(a) - dist(b));
    else if (homeFilters.sort === 'rating') list.sort((a, b) => b.rating - a.rating || dist(a) - dist(b));
    else if (homeFilters.sort === 'wait') list.sort((a, b) => queueWait(a.id).minutes - queueWait(b.id).minutes);
    else list.sort((a, b) => areaRank(a) - areaRank(b) || dist(a) - dist(b) || b.rating - a.rating || b.reviews - a.reviews);
    return list;
  }

  function departmentCount(name) {
    return CLINICS.filter((c) => c.departments.includes(name) && inAreaScope(c)).length;
  }

  let searchSuggestionIndex = -1;

  function searchSuggestionItems(queryRaw) {
    const needle = String(queryRaw || '').trim().toLowerCase();
    if (!needle) return [];
    const items = [];
    const kindOrder = { clinic: 0, doctor: 1, dept: 2 };
    CLINICS.filter(inAreaScope).forEach((c) => {
      const rank = areaRank(c);
      if (c.name.toLowerCase().includes(needle)) {
        items.push({ kind: 'clinic', value: c.id, title: c.name, meta: `${c.area} · ${c.type}`, icon: 'building', score: c.name.toLowerCase().startsWith(needle) ? 0 : 2, rank });
      }
      c.doctors.forEach((d) => {
        if (d.name.toLowerCase().includes(needle) || d.dept.toLowerCase().includes(needle)) {
          items.push({ kind: 'doctor', value: d.name, title: d.name, meta: `${d.dept} · ${c.short}`, icon: 'user', score: d.name.toLowerCase().startsWith(needle) ? 1 : 3, rank });
        }
      });
    });
    DEPARTMENTS.forEach((d) => {
      if (d.name.toLowerCase().includes(needle)) {
        items.push({ kind: 'dept', value: d.name, title: d.name, meta: 'Specialty', icon: d.icon, score: d.name.toLowerCase().startsWith(needle) ? 1 : 3, rank: 0 });
      }
    });
    const seen = new Set();
    return items
      .filter((item) => {
        const key = `${item.kind}|${item.value}|${item.meta}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.score - b.score || a.rank - b.rank || kindOrder[a.kind] - kindOrder[b.kind] || a.title.localeCompare(b.title))
      .slice(0, 8);
  }

  function highlightSuggestionText(text, query) {
    const needle = String(query || '').trim().toLowerCase();
    const idx = needle ? String(text).toLowerCase().indexOf(needle) : -1;
    if (idx < 0) return esc(text);
    return esc(text.slice(0, idx)) + '<mark>' + esc(text.slice(idx, idx + needle.length)) + '</mark>' + esc(text.slice(idx + needle.length));
  }

  function closeSearchSuggestions() {
    const panel = $('#search-suggestions');
    const input = $('#hero-search-input');
    if (panel) {
      panel.hidden = true;
      panel.innerHTML = '';
    }
    searchSuggestionIndex = -1;
    if (input) {
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
  }

  function renderSearchSuggestions() {
    const input = $('#hero-search-input');
    const panel = $('#search-suggestions');
    if (!input || !panel) return;
    const query = input.value.trim();
    if (!query) {
      closeSearchSuggestions();
      return;
    }
    const items = searchSuggestionItems(query);
    searchSuggestionIndex = -1;
    input.removeAttribute('aria-activedescendant');
    if (!items.length) {
      panel.innerHTML = '<div class="search-suggestion-empty">No matching hospitals or doctors</div>';
      panel.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      return;
    }
    panel.innerHTML = items.map((item, i) => `<button class="search-suggestion-option" id="search-suggestion-${i}" type="button" role="option" aria-selected="false" data-action="pick-suggestion" data-kind="${item.kind}" data-value="${esc(item.value)}"><span class="search-suggestion-icon">${icon(item.icon)}</span><span class="search-suggestion-text"><strong>${highlightSuggestionText(item.title, query)}</strong><small>${esc(item.meta)}</small></span></button>`).join('');
    panel.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  function setActiveSearchSuggestion(nextIndex) {
    const options = $$('.search-suggestion-option');
    if (!options.length) return -1;
    searchSuggestionIndex = ((nextIndex % options.length) + options.length) % options.length;
    options.forEach((option, i) => {
      const active = i === searchSuggestionIndex;
      option.classList.toggle('active', active);
      option.setAttribute('aria-selected', String(active));
    });
    const input = $('#hero-search-input');
    const active = options[searchSuggestionIndex];
    if (input && active) input.setAttribute('aria-activedescendant', active.id);
    if (active) active.scrollIntoView({ block: 'nearest' });
    return searchSuggestionIndex;
  }

  function selectSearchSuggestion(option) {
    if (!option) return;
    const kind = option.dataset.kind;
    const value = option.dataset.value || '';
    closeSearchSuggestions();
    if (kind === 'clinic') {
      navigate('#/clinic/' + value);
      return;
    }
    const input = $('#hero-search-input');
    if (kind === 'dept') {
      homeFilters.dept = value;
      homeFilters.q = '';
      if (input) input.value = '';
    } else {
      homeFilters.q = value;
      homeFilters.dept = 'All';
      if (input) input.value = value;
    }
    if ($('#provider-grid')) {
      refreshProviderArea();
      const target = document.getElementById('providers');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      pendingScroll = 'providers';
      navigate('#/');
    }
  }

  function heroPreviewHTML() {
    const myBooking = state.bookings.find((b) => b.mine && b.mode === 'queue' && liveStatus(b) === 'waiting');
    const fallback = CLINICS.filter(inAreaScope)[0] || getClinic(PRIMARY_CLINIC_ID);
    const clinic = myBooking ? getClinic(myBooking.clinicId) : fallback;
    const q = getQueue(clinic.id);
    const token = myBooking ? myBooking.token : q.lastIssued + 1;
    const tokenLabel = clinic.prefix + '-' + token;
    const ahead = Math.max(0, token - q.serving - 1);
    const minutes = ahead * q.avgMin;
    const progress = myBooking
      ? clamp(100 - (ahead / Math.max(1, myBooking.aheadAtBooking || 1)) * 92, 8, 100)
      : 58;
    return `<div class="queue-peek" aria-label="Live queue preview">
      <div class="queue-peek-head">
        <span class="peek-logo">${clinic.monogram}</span>
        <div><h3>${esc(clinic.short)}</h3><p>${esc(clinic.area)} · ${clinic.departments[0]}</p></div>
        <span class="live-pill"><span class="live-dot"></span> Live</span>
      </div>
      <div class="peek-body">
        <div><span class="peek-label">${myBooking ? 'Your token' : 'Next token'}</span><div class="peek-token">${tokenLabel}</div></div>
        <div class="peek-serve"><span>Now serving</span><strong>${clinic.prefix}-${q.serving}</strong></div>
      </div>
      <div class="peek-progress"><i style="width:${progress}%"></i></div>
      <div class="peek-meta"><span>${ahead === 0 ? 'You are next' : ahead + ' people ahead'}</span><span>${q.paused ? 'Queue paused' : (minutes <= 4 ? 'Any moment' : '~' + minutes + ' min')}</span></div>
      <div class="peek-foot">${icon('bell')} ${q.paused ? 'The clinic has paused the queue for now.' : 'We will nudge you when your turn is close.'}</div>
    </div>
    <div class="float-card"><span class="float-icon">${icon('bell')}</span><div><strong>Reminder armed</strong><span>${ahead <= 3 ? 'Your turn is close. Time to head over.' : `You are ${ordinal(ahead + 1)} in line. We will nudge you.`}</span></div></div>`;
  }

  function renderHome() {
    document.title = 'QueueQR — Healthcare';
    const specialtyTiles = DEPARTMENTS.map((d) => {
      const active = homeFilters.dept === d.name;
      return `<button class="specialty ${active ? 'active' : ''}" type="button" data-action="pick-dept" data-dept="${esc(d.name)}" data-dept-tile="${esc(d.name)}" style="--accent:${d.color};--soft:${d.soft}">
        <span class="specialty-icon">${icon(d.icon)}</span>
        <span><strong>${esc(d.name)}</strong><small>${esc(d.blurb)}</small></span>
        <span class="count">${departmentCount(d.name)}</span>
      </button>`;
    }).join('');

    return `<div class="hero-shell"><div class="container">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow" aria-hidden="true">Healthcare</span>
          <h1 class="sr-only">Healthcare</h1>
          <form class="hero-search" data-form="hero-search" role="search">
            <div class="search-wrap">
              <div class="search-field">${icon('search')}<input id="hero-search-input" type="search" name="q" value="${esc(homeFilters.q)}" placeholder="Specialty, clinic or doctor" aria-label="Search clinics and doctors" aria-autocomplete="list" aria-controls="search-suggestions" aria-expanded="false" role="combobox" autocomplete="off"></div>
              <div class="search-suggestions" id="search-suggestions" role="listbox" aria-label="Search suggestions" hidden></div>
            </div>
            <button class="search-loc" type="button" data-action="open-location" aria-label="Change area. Current area: ${esc(state.location)}">${icon('map-pin')} ${esc(state.location)} ${icon('chevron-down', 'loc-caret')}</button>
            <button class="btn btn-primary" type="submit">Search</button>
          </form>
          <div class="hero-quick"><span>Popular:</span><button type="button" data-action="quick-search" data-q="General Medicine">General Medicine</button><button type="button" data-action="quick-search" data-q="Dental">Dental</button><button type="button" data-action="quick-search" data-q="Diagnostics">Diagnostics</button></div>
          <div class="hero-trust">
            <span>${icon('building')} Public facility listings</span>
            <span>${icon('clock')} Demo live queues</span>
            <span>${icon('bell')} Turn reminders</span>
          </div>
        </div>
        <div class="hero-visual">${heroPreviewHTML()}</div>
      </section>
    </div></div>
    <div class="container">
      <div class="trust-strip" aria-label="Platform highlights">
        <span>${icon('building')} ${CLINICS.length} hospitals &amp; clinics</span><span class="divider"></span>
        <span>${icon('pill')} ${PHARMACIES.length} listed medical shops</span><span class="divider"></span>
        <span>${icon('stethoscope')} ${DEPARTMENTS.length} care specialties</span><span class="divider"></span>
        <span>${icon('qr')} Demo queues &amp; QR tracking</span>
      </div>
      <section class="section" id="specialties">
        <div class="section-head">
          <div><span class="eyebrow muted">Browse by need</span><h2>What kind of care are you looking for?</h2><p>Pick a department to see nearby hospitals, clinics and diagnostic centres that offer it.</p></div>
          <a class="section-link" href="#/visits">Your visits ${icon('arrow-right')}</a>
        </div>
        <div class="specialty-grid" id="specialty-grid">${specialtyTiles}</div>
      </section>
      <section class="section section-tight" id="providers">
        <div class="results-head">
          <div><span class="eyebrow muted">Near you</span><h2 id="results-title">Hospitals &amp; clinics ${areaLabel()}</h2><p id="results-count"></p></div>
          <span class="pill pill-green">${icon('navigation')} Sorted for your area</span>
        </div>
        <div class="results-tools" id="results-tools">
          <button class="filter-chip" type="button" data-action="pick-dept" data-dept="All" data-chip-dept aria-pressed="${homeFilters.dept === 'All'}">All specialties</button>
          <button class="filter-chip" type="button" data-action="toggle-filter" data-filter="openNow" aria-pressed="${homeFilters.openNow}">${icon('sun')} Open now</button>
          <button class="filter-chip" type="button" data-action="toggle-filter" data-filter="affordable" aria-pressed="${homeFilters.affordable}">${icon('wallet')} Under ₹500</button>
          <button class="filter-chip" type="button" data-action="toggle-filter" data-filter="shortWait" aria-pressed="${homeFilters.shortWait}">${icon('clock')} Under 20 min</button>
          <label class="sort-wrap" for="sort-select">Sort by
            <select id="sort-select" data-sort>
              <option value="recommended" ${homeFilters.sort === 'recommended' ? 'selected' : ''}>Recommended</option>
              <option value="distance" ${homeFilters.sort === 'distance' ? 'selected' : ''}>Nearest</option>
              <option value="wait" ${homeFilters.sort === 'wait' ? 'selected' : ''}>Shortest wait</option>
              <option value="fee" ${homeFilters.sort === 'fee' ? 'selected' : ''}>Lowest fee</option>
              <option value="rating" ${homeFilters.sort === 'rating' ? 'selected' : ''}>Top rated</option>
            </select>
          </label>
        </div>
        <p class="demo-disclaimer">${icon('info')}<span><strong>Public listing data:</strong> hospital names, addresses, phone numbers and doctor names come from public sources. Fees, ratings, availability, wait times and queue positions are <strong>simulated demo data</strong>.</span></p>
        <div class="provider-grid" id="provider-grid"></div>
      </section>
      <section class="section section-tight" id="pharmacies">
        <div class="results-head">
          <div><span class="eyebrow muted">Medical shops</span><h2 id="pharmacy-title">Pharmacies ${areaLabel()}</h2><p id="pharmacy-count"></p></div>
          <span class="pill">${icon('pill')} Public listing</span>
        </div>
        <div class="pharmacy-grid" id="pharmacy-grid"></div>
      </section>
      <section class="section-tight">
        <div class="how-band" id="how-it-works">
          <div class="how-intro"><span class="eyebrow">How it works</span><h2>A queue that follows you, not the other way around.</h2><p>Book from your phone and arrive when it is actually your turn.</p></div>
          <div class="how-steps">
            <div class="how-step"><span class="step-num">1</span><h3>Find the right care</h3><p>Search by department, compare fees and distance, and check the live wait.</p></div>
            <div class="how-step"><span class="step-num">2</span><h3>Take a token or slot</h3><p>Join the queue remotely or reserve a fixed appointment time.</p></div>
            <div class="how-step"><span class="step-num">3</span><h3>Arrive near your turn</h3><p>Track your position live and get a nudge when you are 3rd in line.</p></div>
          </div>
        </div>
        <div class="clinic-cta-band">
          <div><h2>Run a calmer waiting room.</h2><p>Give your front desk one place to call the next patient, pause the queue and show a live status screen.</p></div>
          <a class="btn btn-teal btn-lg" href="#/provider">Open clinic dashboard ${icon('arrow-right')}</a>
        </div>
      </section>
    </div>`;
  }

  function clinicCardHTML(c) {
    const w = queueWait(c.id);
    const queueLabel = w.paused ? 'Paused' : (w.minutes <= 4 ? '<5 min' : '~' + w.minutes + ' min');
    const tags = c.tags.slice(0, 3).map((t) => `<span>${esc(t)}</span>`).join('');
    const extra = c.tags.length > 3 ? `<span class="more">+${c.tags.length - 3}</span>` : '';
    const distance = formatDistance(facilityDistance(c));
    return `<article class="clinic-card" style="--accent:${c.accent};--soft:${c.soft}">
      <div class="clinic-art">
        <span class="clinic-monogram">${esc(c.monogram)}</span>
        <span class="clinic-wait ${!w.paused && w.minutes < 20 ? 'is-live' : ''}" title="Simulated demo queue">${icon(w.paused ? 'pause' : 'clock')} ${queueLabel}</span>
      </div>
      <div class="clinic-body">
        <div class="clinic-title-row">
          <div class="clinic-heading">
            <a class="clinic-title" href="#/clinic/${c.id}">${esc(c.name)}</a>
            <div class="clinic-meta">
              <span class="rating" title="Simulated demo rating">${icon('star', 'icon-fill')} ${c.rating.toFixed(1)}</span>
              <span class="muted-note">demo</span><span class="dot"></span>
              <span>${esc(c.type)}</span><span class="dot"></span>
              <span>${esc(c.area)}</span><span class="dot"></span><span>${distance}</span>
            </div>
          </div>
          <span class="listing-chip compact" title="Facility details from a public listing">${icon('info')} Public listing</span>
        </div>
        <div class="clinic-tags">${tags}${extra}</div>
        <div class="clinic-foot">
          <div class="clinic-fee">Demo fee from <strong>${money(c.fee)}</strong><span class="clinic-next">${icon('calendar')} Demo slot ${esc(c.doctors[0].next.replace('Today, ', ''))}</span></div>
          <div class="clinic-ends">
            ${mapsLink(c, 'Map', 'map-chip')}
            <a class="clinic-cta" href="#/clinic/${c.id}" aria-label="View ${esc(c.name)}">View clinic ${icon('arrow-right')}</a>
          </div>
        </div>
      </div>
    </article>`;
  }

  function emptyResultsHTML() {
    return `<div class="empty-state"><span class="empty-icon">${icon('search')}</span><h3>No clinics match those filters</h3><p>Try another specialty or clear the filters to see all listed clinics.</p><button class="btn btn-primary" type="button" data-action="clear-filters">Clear filters</button></div>`;
  }

  function pharmacyCardHTML(p) {
    const distance = formatDistance(facilityDistance(p));
    return `<article class="pharmacy-card">
      <div class="pharmacy-art"><span class="pharmacy-icon">${icon('pill')}</span>${listingChip('Public listing')}</div>
      <div class="pharmacy-body">
        <h3>${esc(p.name)}</h3>
        <p class="pharmacy-address">${icon('map-pin')} <span>${esc(p.address)}</span></p>
        <div class="pharmacy-facts">
          <span>${icon('navigation')} ${distance}</span>
          <span>${icon('clock')} ${esc(p.hours)}</span>
        </div>
        <div class="pharmacy-actions">
          <a href="tel:${esc(p.phone.replace(/[^\d+]/g, ''))}">${icon('phone')} Call</a>
          ${mapsLink(p, 'Directions', 'map-link')}
          ${sourceLink(p)}
        </div>
      </div>
    </article>`;
  }

  function refreshPharmacyArea() {
    const grid = $('#pharmacy-grid');
    if (!grid) return;
    const list = scopedPharmacies();
    grid.innerHTML = list.length
      ? list.map(pharmacyCardHTML).join('')
      : `<div class="empty-state"><span class="empty-icon">${icon('pill')}</span><h3>No listed pharmacies in this area</h3><p>Choose another area or show all of Bengaluru.</p><button class="btn btn-primary" type="button" data-action="open-location">Change area</button></div>`;
    const count = $('#pharmacy-count');
    if (count) count.textContent = `${list.length} listed medical ${list.length === 1 ? 'shop' : 'shops'} · phone and timings from public listings`;
    const title = $('#pharmacy-title');
    if (title) title.textContent = `Pharmacies ${areaLabel()}`;
  }

  function refreshProviderArea() {
    const grid = $('#provider-grid');
    if (grid) {
      const list = filteredClinics();
      grid.innerHTML = list.length ? list.map(clinicCardHTML).join('') : emptyResultsHTML();
      const count = $('#results-count');
      if (count) count.textContent = `${list.length} ${list.length === 1 ? 'clinic' : 'clinics'} · demo live queue · ${homeFilters.dept === 'All' ? 'all specialties' : homeFilters.dept}`;
      const title = $('#results-title');
      if (title) title.textContent = resultsHeading();
      $$('[data-action="toggle-filter"]').forEach((chip) => {
        const key = chip.dataset.filter;
        chip.setAttribute('aria-pressed', String(Boolean(homeFilters[key])));
      });
      const allChip = $('[data-chip-dept]');
      if (allChip) allChip.setAttribute('aria-pressed', String(homeFilters.dept === 'All'));
      $$('[data-dept-tile]').forEach((tile) => tile.classList.toggle('active', tile.dataset.deptTile === homeFilters.dept));
    }
    refreshPharmacyArea();
  }

  // ---------- clinic detail ----------
  function renderClinicPage(id) {
    const c = getClinic(id);
    if (!c) return notFoundPage('We could not find that clinic.');
    document.title = `${c.name} — QueueQR`;
    const q = getQueue(c.id);
    const w = queueWait(c.id);
    const dist = facilityDistance(c);
    const distanceLabel = dist == null ? 'Bengaluru' : formatDistance(dist) + ' away';
    const tags = c.departments.map((d) => `<span class="pill pill-teal">${esc(d)}</span>`).join('');
    const doctors = c.doctors.map((d, i) => `<div class="doctor-row">
      <span class="avatar ${d.tone || (i % 2 ? 'blue' : '')}">${esc(d.initials)}</span>
      <div class="doctor-info"><strong>${esc(d.name)}</strong><span>${esc(d.qualification)}</span><span>${esc(d.dept)} · public listing</span></div>
      <div class="doctor-slot"><small>Demo slot</small><strong>${esc(d.next)}</strong><button class="btn btn-outline btn-sm" type="button" data-action="open-booking" data-clinic="${c.id}" data-mode="slot" data-doctor="${d.id}">Book slot</button></div>
    </div>`).join('');
    const services = c.services.map((s) => `<div class="service-row"><div><strong>${esc(s.name)}</strong><small>${esc(s.dept)} · ${esc(s.duration)}</small></div><div class="service-fee">${money(s.fee)}<small>${esc(s.note || '')}</small></div></div>`).join('');
    const highlights = c.tags.map((tag) => `<div class="amenity">${icon('check-circle')} ${esc(tag)}</div>`).join('');
    const mapsButton = mapsLink(c, 'Directions', 'btn btn-outline btn-sm');

    return pageShell(`<div class="container page">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/">Find care</a>${icon('chevron-right')}<span>${esc(c.area)}</span>${icon('chevron-right')}<span>${esc(c.name)}</span></nav>
      <section class="clinic-hero">
        <div class="clinic-hero-logo" style="--accent:${c.accent};--soft:${c.soft}">${esc(c.monogram)}</div>
        <div class="clinic-hero-info">
          <h1>${esc(c.name)} ${listingChip()}</h1>
          <div class="meta"><span class="rating" title="Simulated demo rating">${icon('star', 'icon-fill')} ${c.rating.toFixed(1)} <span class="muted-note">(demo rating)</span></span><span class="dot"></span><span>${esc(c.type)}</span><span class="dot"></span><span>${esc(c.address)}</span><span class="dot"></span><span>${distanceLabel}</span></div>
          <div class="tags">${tags}</div>
        </div>
        <div class="clinic-hero-actions">
          <span class="open-state ${c.open ? '' : 'closed'}"><span class="live-dot"></span>${c.open ? 'Open now' : 'Closed'} · ${esc(c.hours)}</span>
          <a class="btn btn-outline btn-sm" href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${icon('phone')} ${esc(c.phone)}</a>
          ${mapsButton}
        </div>
      </section>
      <div class="listing-note info-note">${icon('info')}<span><strong>Public listing.</strong> Facility name, address, phone, specialities and doctor details are from ${esc(c.sourceName)}. <a class="inline-source" href="${c.website}" target="_blank" rel="noopener">View public source</a>. Fees, ratings, availability and queue positions are <strong>simulated demo data</strong>.</span></div>
      <div class="detail-grid">
        <div class="detail-main">
          <section class="panel">
            <div class="panel-head"><h2>About the facility</h2>${listingChip()}</div>
            <p class="lead">${esc(c.about)}</p>
            <div class="amenity-grid" style="margin-top:18px">${highlights}</div>
          </section>
          <section class="panel" id="doctors">
            <div class="panel-head"><h2>Doctors &amp; specialists</h2><span class="pill">${c.doctors.length} publicly listed</span></div>
            <div class="doctor-list">${doctors}</div>
            <p class="panel-footnote">Names and qualifications are taken from public hospital listings. Demo slots do not represent real availability.</p>
          </section>
          <section class="panel" id="services">
            <div class="panel-head"><h2>Services &amp; fees</h2><span class="pill">Simulated demo fees</span></div>
            <div class="service-list">${services}</div>
            <p class="panel-footnote">Fees are illustrative and are not quotations. Confirm current charges directly with the facility.</p>
          </section>
          <section class="panel">
            <div class="panel-head"><h2>Good to know</h2></div>
            <div class="info-note">${icon('info')}<span>${PUBLIC_DATA_NOTE}</span></div>
            <p class="source-row">${sourceLink(c)} ${mapsLink(c, 'Open in Google Maps', 'inline-map-link')}</p>
          </section>
        </div>
        <aside class="booking-rail">
          <div class="booking-card">
            <div class="fee-line"><div><small>Simulated fee from</small><strong>${money(c.fee)}</strong><span>Pay at the clinic</span></div><span class="pill ${c.open ? 'pill-green' : ''}">${c.open ? 'Open now' : 'Closed'}</span></div>
            <h3 style="margin-top:14px">Book your visit</h3>
            <p>Join the live queue from anywhere, or reserve a simulated appointment slot.</p>
            <div class="queue-mini">
              <div class="queue-mini-top"><span><span class="live-dot"></span> Demo live queue</span><span style="color:var(--muted-2);font-size:9px">Updated just now</span></div>
              <div class="queue-mini-main">
                <div><small>Now serving</small><strong>${c.prefix}-${q.serving}</strong><small>${w.paused ? 'Queue paused by clinic' : w.ahead + ' people in queue'}</small></div>
                <div class="wait"><small>Estimated wait</small><strong>${w.paused ? 'Paused' : (w.minutes <= 4 ? 'Any moment' : '~' + w.minutes + ' min')}</strong></div>
              </div>
            </div>
            <div class="booking-qr">
              <div class="qr-box js-qr" data-qr="${esc(pageUrl('#/clinic/' + c.id + '?join=1'))}" role="img" aria-label="QR code to join the ${esc(c.name)} queue"></div>
              <div class="booking-qr-copy"><strong>Scan to join queue</strong><span>Open this clinic's form, enter your details and get your token.</span></div>
            </div>
            <button class="btn btn-primary btn-block" type="button" data-action="open-booking" data-clinic="${c.id}" data-mode="queue">${icon('users')} Join queue</button>
            <div class="divider-text">or book a slot</div>
            <button class="btn btn-light btn-block" type="button" data-action="open-booking" data-clinic="${c.id}" data-mode="slot">${icon('calendar')} Choose a time</button>
            <div class="fine">${icon('shield')} No payment now · free cancellation</div>
            <div class="fine fine-muted">${icon('info')} Public facility details · demo fees, slots and queue</div>
          </div>
        </aside>
      </div>
    </div>`, `${c.name} — QueueQR`);
  }

  // ---------- location picker ----------
  function openLocationModal() {
    const options = LOCATIONS.map((l) => {
      const counts = locationCounts(l.name);
      const active = l.name === state.location;
      const bits = [];
      if (counts.clinics) bits.push(`${counts.clinics} care ${counts.clinics === 1 ? 'listing' : 'listings'}`);
      if (counts.pharmacies) bits.push(`${counts.pharmacies} ${counts.pharmacies === 1 ? 'pharmacy' : 'pharmacies'}`);
      return `<button class="location-option ${active ? 'active' : ''}" type="button" data-action="pick-location" data-location="${esc(l.name)}" data-detail="${esc(l.detail)}">
        <span class="location-icon">${icon(l.name === 'All Bengaluru' ? 'grid' : 'map-pin')}</span>
        <span class="location-copy"><strong>${esc(l.name)}</strong><small>${esc(l.detail)}</small></span>
        <span class="location-count">${bits.length ? bits.join(' · ') : 'No listed facilities yet'}</span>
        ${active ? `<span class="location-check">${icon('check')}</span>` : ''}
      </button>`;
    }).join('');

    $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop">
      <div class="modal location-modal" role="dialog" aria-modal="true" aria-labelledby="location-title">
        <div class="modal-head">
          <div><div class="modal-kicker">Change area</div><h2 id="location-title">Where are you looking for care?</h2><p>Pick an area to see hospitals and pharmacies nearby. Distance is measured from the area centre.</p></div>
          <button class="modal-close" type="button" data-action="close-modal" aria-label="Close area picker">${icon('x')}</button>
        </div>
        <div class="modal-body">
          <div class="field">
            <label for="location-search">Search areas</label>
            <input id="location-search" type="search" placeholder="Indiranagar, Jayanagar, RR Nagar…" autocomplete="off">
          </div>
          <div class="location-grid">${options}</div>
          <p class="location-empty" id="location-empty" hidden>No areas match that search.</p>
          <p class="modal-note">Public facility listings only. Queue positions, fees, ratings and appointment slots are simulated demo data.</p>
        </div>
      </div>
    </div>`;
    document.body.classList.add('modal-open');
    setTimeout(() => {
      const input = $('#location-search');
      if (input) input.focus({ preventScroll: true });
    }, 80);
  }

  // ---------- booking modal ----------
  let bookingDraft = null;

  function doctorsFor(clinic, service) {
    const list = clinic.doctors.filter((d) => d.dept === service.dept);
    return list.length ? list : clinic.doctors;
  }

  function openBooking(clinicId, mode = 'queue', opts = {}) {
    const clinic = getClinic(clinicId);
    if (!clinic) return;
    let service = opts.serviceId ? clinic.services.find((s) => s.id === opts.serviceId) : null;
    let doctor = opts.doctorId ? clinic.doctors.find((d) => d.id === opts.doctorId) : null;
    if (doctor) service = service || clinic.services.find((s) => s.dept === doctor.dept) || clinic.services[0];
    if (!service) service = clinic.services[0];
    if (!doctor) doctor = clinic.doctors.find((d) => d.dept === service.dept) || clinic.doctors[0];
    bookingDraft = {
      clinicId, mode, serviceId: service.id, doctorId: doctor.id,
      name: state.profile.name || 'Aarav Sharma', phone: state.profile.phone || '98450 12345',
      slotDay: 0, slotTime: null
    };
    renderBookingModal(true);
  }

  function renderBookingModal(focusName = false) {
    if (!bookingDraft) return;
    const clinic = getClinic(bookingDraft.clinicId);
    if (!clinic) return;
    const service = clinic.services.find((s) => s.id === bookingDraft.serviceId) || clinic.services[0];
    const staff = doctorsFor(clinic, service);
    let doctor = staff.find((d) => d.id === bookingDraft.doctorId);
    if (!doctor) { doctor = staff[0]; bookingDraft.doctorId = doctor.id; }
    const mode = bookingDraft.mode;
    const q = getQueue(clinic.id);
    const nextToken = q.lastIssued + 1;
    const ahead = Math.max(0, nextToken - q.serving - 1);
    const minutes = ahead * q.avgMin;
    const days = [0, 1, 2].map((offset) => {
      const iso = addDaysISO(offset);
      const label = offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : fmtDate(iso);
      return `<button class="slot-chip ${bookingDraft.slotDay === offset ? 'active' : ''}" type="button" data-action="slot-day" data-day="${offset}">${label}</button>`;
    }).join('');
    const times = ['10:00 AM', '10:30 AM', '11:30 AM', '4:00 PM', '4:30 PM', '5:30 PM'].map((time) =>
      `<button class="slot-chip ${bookingDraft.slotTime === time ? 'active' : ''}" type="button" data-action="slot-time" data-time="${time}">${time}</button>`
    ).join('');
    const serviceOptions = clinic.services.map((s) => `<option value="${s.id}" ${s.id === service.id ? 'selected' : ''}>${esc(s.name)} · ${money(s.fee)}</option>`).join('');
    const doctorOptions = staff.map((d) => `<option value="${d.id}" ${d.id === doctor.id ? 'selected' : ''}>${esc(d.name)} · ${esc(d.dept)}</option>`).join('');
    const slotSummary = bookingDraft.slotTime
      ? `${fmtDate(addDaysISO(bookingDraft.slotDay))}, ${bookingDraft.slotTime}`
      : 'Choose a day and time';
    const preview = mode === 'queue'
      ? `<div class="booking-preview"><span class="preview-token">${clinic.prefix}-${nextToken}</span><div><strong>Your estimated token</strong><span>${ahead} ${ahead === 1 ? 'person' : 'people'} ahead · ${q.paused ? 'queue paused' : (minutes <= 4 ? 'you are next' : '~' + minutes + ' min wait')}</span></div><span class="preview-wait">${money(service.fee)}</span></div>`
      : `<div class="booking-preview"><span class="preview-token">${icon('calendar')}</span><div><strong id="slot-summary">${slotSummary}</strong><span>${esc(doctor.name)} · ${esc(service.name)}</span></div><span class="preview-wait">${money(service.fee)}</span></div>`;

    $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop">
      <form class="modal" id="booking-form" data-form="booking" role="dialog" aria-modal="true" aria-labelledby="booking-title">
        <div class="modal-head">
          <div><div class="modal-kicker">Book a demo visit</div><h2 id="booking-title">${esc(clinic.name)}</h2><p>${esc(clinic.type)} · ${esc(clinic.area)} · ${formatDistance(facilityDistance(clinic))}</p></div>
          <button class="modal-close" type="button" data-action="close-modal" aria-label="Close booking">${icon('x')}</button>
        </div>
        <div class="modal-body">
          <div class="mode-tabs" role="tablist" aria-label="Booking type">
            <button class="mode-tab ${mode === 'queue' ? 'active' : ''}" type="button" role="tab" aria-selected="${mode === 'queue'}" data-action="booking-mode" data-mode="queue">${icon('users')} Live queue</button>
            <button class="mode-tab ${mode === 'slot' ? 'active' : ''}" type="button" role="tab" aria-selected="${mode === 'slot'}" data-action="booking-mode" data-mode="slot">${icon('calendar')} Time slot</button>
          </div>
          <div class="field">
            <label for="booking-service">Service</label>
            <select id="booking-service" data-draft="service">${serviceOptions}</select>
          </div>
          <div class="field">
            <label for="booking-doctor">Doctor</label>
            <select id="booking-doctor" data-draft="doctor">${doctorOptions}</select>
          </div>
          ${mode === 'slot' ? `<div class="field"><span class="slot-label">Day</span><div class="slot-grid">${days}</div></div><div class="field"><span class="slot-label">Time</span><div class="slot-grid">${times}</div></div>` : ''}
          <div class="field-row">
            <div class="field"><label for="booking-name">Patient name</label><input id="booking-name" type="text" value="${esc(bookingDraft.name)}" placeholder="Full name" data-draft-input="name" autocomplete="name"></div>
            <div class="field"><label for="booking-phone">Mobile number</label><input id="booking-phone" type="tel" value="${esc(bookingDraft.phone)}" placeholder="10-digit mobile" data-draft-input="phone" autocomplete="tel" inputmode="numeric"></div>
          </div>
          ${preview}
          <div class="error-text" id="booking-error" role="alert"></div>
          <p class="modal-note">Demo booking · facility details are from a public listing; fees, tokens and slots are simulated. No payment is taken and no SMS is sent.</p>
        </div>
        <div class="modal-foot">
          <button class="btn btn-light" type="button" data-action="close-modal">Cancel</button>
          <button class="btn btn-primary" type="submit">${mode === 'queue' ? 'Confirm &amp; get token' : 'Confirm appointment'} ${icon('arrow-right')}</button>
        </div>
      </form>
    </div>`;
    document.body.classList.add('modal-open');
    if (focusName) setTimeout(() => { const input = $('#booking-name'); if (input) input.focus({ preventScroll: true }); }, 80);
  }

  function closeModal() {
    $('#modal-root').innerHTML = '';
    document.body.classList.remove('modal-open');
    bookingDraft = null;
    walkinDraft = null;
  }

  function createBooking() {
    if (!bookingDraft) return;
    const clinic = getClinic(bookingDraft.clinicId);
    const service = clinic.services.find((s) => s.id === bookingDraft.serviceId) || clinic.services[0];
    const doctor = clinic.doctors.find((d) => d.id === bookingDraft.doctorId) || clinic.doctors[0];
    const name = bookingDraft.name.trim();
    const phone = bookingDraft.phone.trim();
    if (name.length < 2) return showBookingError('Please enter the patient name.');
    if (phone.replace(/\D/g, '').length < 10) return showBookingError('Please enter a valid 10-digit mobile number.');
    if (bookingDraft.mode === 'slot' && !bookingDraft.slotTime) return showBookingError('Please choose a time slot to continue.');
    const q = getQueue(clinic.id);
    const isQueue = bookingDraft.mode === 'queue';
    let token = null;
    let aheadAtBooking = null;
    if (isQueue) {
      token = q.lastIssued + 1;
      q.lastIssued = token;
      q.updatedAt = Date.now();
      aheadAtBooking = Math.max(0, token - q.serving - 1);
    }
    const booking = {
      id: uid('bk'), ref: 'QQ-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      clinicId: clinic.id, clinicName: clinic.name, area: clinic.area,
      serviceId: service.id, serviceName: service.name, doctorId: doctor.id, doctorName: doctor.name,
      mode: bookingDraft.mode, token, tokenLabel: token ? clinic.prefix + '-' + token : null,
      fee: service.fee, patientName: name, phone, createdAt: Date.now(),
      aheadAtBooking, remind: true, status: isQueue ? 'waiting' : 'confirmed', mine: true, source: 'online',
      slotDate: isQueue ? null : addDaysISO(bookingDraft.slotDay), slotTime: isQueue ? null : bookingDraft.slotTime
    };
    state.bookings.unshift(booking);
    state.profile = { name, phone };
    persist();
    closeModal();
    if (isQueue) {
      flash = `You are in the queue. Your token is ${booking.tokenLabel}.`;
      navigate('#/queue/' + booking.id);
    } else {
      flash = `Appointment confirmed for ${fmtDate(booking.slotDate)}, ${booking.slotTime}.`;
      navigate('#/visits');
    }
  }

  function showBookingError(message) {
    const error = $('#booking-error');
    if (!error) return;
    error.textContent = message;
    error.classList.add('show');
    error.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function notFoundPage(message = 'The page you are looking for does not exist.') {
    return pageShell(`<div class="container page"><div class="empty-state" style="margin-top:30px"><span class="empty-icon">${icon('alert')}</span><h3>Page not found</h3><p>${esc(message)}</p><a class="btn btn-primary" href="#/">Back to find care</a></div></div>`, 'Not found — QueueQR');
  }

  // ---------- live queue ----------
  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  function renderQueuePage(id) {
    const b = state.bookings.find((x) => x.id === id);
    if (!b) return notFoundPage('That queue token could not be found.');
    const c = getClinic(b.clinicId);
    if (!c) return notFoundPage('That clinic is no longer listed.');
    const q = getQueue(c.id);
    const status = liveStatus(b);
    document.title = `${b.tokenLabel || 'Visit'} — Live queue — QueueQR`;
    const meta = statusMeta(b);

    if (status === 'cancelled' || status === 'done') {
      const isCancelled = status === 'cancelled';
      return pageShell(`<div class="container queue-page">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/visits">My visits</a>${icon('chevron-right')}<span>${esc(c.name)}</span></nav>
        <section class="queue-hero ${isCancelled ? 'cancelled' : ''}">
          <div class="queue-hero-head"><div class="queue-clinic"><span class="mini-logo">${esc(c.monogram)}</span><div><strong>${esc(c.name)}</strong><span>${esc(c.area)} · ${esc(c.address)}</span></div></div><span class="queue-live">${icon(isCancelled ? 'x' : 'check')} ${isCancelled ? 'Token cancelled' : 'Visit completed'}</span></div>
          <div class="queue-main">
            <div class="queue-block"><span class="q-label">${esc(b.serviceName)}</span><div class="token-value">${b.tokenLabel || '—'}<small>${isCancelled ? 'This token is no longer active' : 'Token completed'}</small></div></div>
            <div class="queue-block"><span class="q-label">Clinic queue now</span><div class="now-value">${c.prefix}-${q.serving}</div><span class="q-sub">${q.paused ? 'Queue currently paused' : 'Live status'}</span></div>
            <div class="queue-block"><span class="q-label">${isCancelled ? 'Need care?' : 'Felt unwell again?'}</span><div class="wait-value">Book again</div><span class="q-sub">${esc(b.doctorName)}</span></div>
          </div>
        </section>
        <div class="queue-content">
          <section class="panel queue-status-card">
            <span class="big-status-icon ${isCancelled ? 'coral' : ''}">${icon(isCancelled ? 'x' : 'check-circle')}</span>
            <h2>${isCancelled ? 'Your token was cancelled' : 'Your visit is complete'}</h2>
            <p>${isCancelled ? 'No charge was made. You can join the queue again at any time, or book a fixed slot instead.' : 'We hope the visit went well. Your booking is saved in My visits for reference.'}</p>
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
              <button class="btn btn-primary" type="button" data-action="open-booking" data-clinic="${c.id}" data-mode="queue">Join queue again</button>
              <a class="btn btn-light" href="#/clinic/${c.id}">View clinic</a>
              <a class="btn btn-ghost" href="#/visits">All visits</a>
            </div>
          </section>
          <div class="queue-side">
            <div class="panel">
              <h3 style="font-size:14px">Visit details</h3>
              <div class="visit-facts" style="grid-template-columns:1fr 1fr">
                <div class="visit-fact"><span>Service</span><strong>${esc(b.serviceName)}</strong></div>
                <div class="visit-fact"><span>Doctor</span><strong>${esc(b.doctorName)}</strong></div>
                <div class="visit-fact"><span>Clinic</span><strong>${esc(c.short)}</strong></div>
                <div class="visit-fact"><span>Booking ref</span><strong>${esc(b.ref)}</strong></div>
              </div>
              <div class="info-note">${icon('phone')}<span>${esc(c.address)}<br><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}" style="font-weight:700;color:var(--accent-ink)">${esc(c.phone)}</a> · ${mapsLink(c, 'Directions', 'inline-map-link')}</span></div>
            </div>
            <div class="qr-card"><h3>Clinic queue</h3><p>Scan to see the current live status</p><div class="qr-box js-qr" data-qr="${esc(pageUrl('#/clinic/' + c.id))}"></div><span class="qr-link">${icon('qr')} Share this clinic</span></div>
          </div>
        </div>
      </div>`, `Visit status — QueueQR`);
    }

    const ahead = Math.max(0, b.token - q.serving - 1);
    const position = ahead + 1;
    const isTurn = status === 'serving';
    const eta = isTurn ? 0 : ahead * q.avgMin;
    const startAhead = Math.max(0, b.aheadAtBooking == null ? ahead : b.aheadAtBooking);
    const progress = isTurn ? 100 : clamp(8 + (1 - ahead / Math.max(1, startAhead)) * 88, 8, 96);
    const waitText = isTurn ? 'It is your turn' : q.paused ? 'Queue paused' : eta <= 4 ? (ahead === 0 ? 'You are next' : 'Any moment') : '~' + eta + ' min';
    const timeline = [
      { title: 'Checked in', desc: `Token ${b.tokenLabel} issued · ${esc(b.serviceName)}`, state: 'done', icon: 'check', time: fmtDateTime(b.createdAt) },
      { title: 'In queue', desc: status === 'waiting' ? `${ordinal(position)} in line · ${ahead} ${ahead === 1 ? 'person' : 'people'} ahead${q.paused ? ' · queue paused' : ''}` : 'Your turn was called', state: status === 'waiting' ? 'active' : 'done', icon: 'users', time: status === 'waiting' ? 'Now' : '' },
      { title: 'Your turn', desc: isTurn ? 'Please head to the clinic now.' : 'We will nudge you 3 patients before your turn.', state: isTurn ? 'active' : 'done', icon: 'bell', time: isTurn ? 'Now' : (b.remind ? 'Reminder on' : '') },
      { title: 'Consultation', desc: `${esc(b.doctorName)} · ${esc(b.serviceName)}`, state: status === 'done' ? 'done' : '', icon: 'stethoscope', time: '' }
    ].map((step) => `<div class="timeline-item ${step.state}"><span class="timeline-dot">${step.state === 'active' ? '<span class="live-dot"></span>' : icon(step.icon)}</span><div class="timeline-copy"><strong>${step.title}</strong><span>${step.desc}</span>${step.time ? `<span class="time">${step.time}</span>` : ''}</div></div>`).join('');

    return pageShell(`<div class="container queue-page">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/visits">My visits</a>${icon('chevron-right')}<span>${esc(c.name)}</span>${icon('chevron-right')}<span>${b.tokenLabel} live queue</span></nav>
      <section class="queue-hero ${isTurn ? 'turn' : ''}">
        <div class="queue-hero-head">
          <div class="queue-clinic"><span class="mini-logo">${esc(c.monogram)}</span><div><strong>${esc(c.name)}</strong><span>${esc(c.area)} · ${esc(c.address)}</span></div></div>
          <span class="queue-live"><span class="live-dot"></span> Live queue</span>
        </div>
        <div class="queue-main">
          <div class="queue-block"><span class="q-label">Your token</span><div class="token-value">${b.tokenLabel}<small>${esc(b.patientName)} · ${esc(meta.label)}</small></div></div>
          <div class="queue-block"><span class="q-label">Now serving</span><div class="now-value">${c.prefix}-${q.serving}</div><span class="q-sub">${q.paused ? 'Queue currently paused' : 'Updates automatically'}</span></div>
          <div class="queue-block"><span class="q-label">${isTurn ? 'Next step' : 'Your position'}</span><div class="wait-value">${isTurn ? 'Head in now' : ordinal(position) + ' in line'}</div><span class="q-note">${icon('clock')} ${waitText}</span></div>
        </div>
        <div class="queue-progress">
          <div class="bar"><i style="width:${progress}%"></i></div>
          <div class="labels"><span>Checked in</span><span>${ahead === 0 && !isTurn ? 'You are next' : 'Your turn'}</span></div>
        </div>
        ${isTurn ? `<div class="turn-banner">${icon('bell')} It is your turn. Please head to the clinic and show token ${b.tokenLabel} at the front desk.</div>` : ''}
        ${q.paused ? `<div class="paused-banner">${icon('pause')}<span>The clinic has paused the queue for a short break. Your position is safe — the page will update when they resume.</span></div>` : ''}
      </section>
      <div class="queue-content">
        <div class="detail-main">
          <section class="panel queue-timeline">
            <div class="panel-head"><h2>What happens next</h2><span class="pill ${isTurn ? 'pill-green' : 'pill-gold'}">${isTurn ? 'It is your turn' : q.paused ? 'Paused' : 'Live'}</span></div>
            <div class="timeline">${timeline}</div>
          </section>
          <section class="panel">
            <div class="panel-head"><h2>Visit details</h2><span class="pill">${esc(b.ref)}</span></div>
            <div class="visit-facts">
              <div class="visit-fact"><span>Service</span><strong>${esc(b.serviceName)}</strong></div>
              <div class="visit-fact"><span>Doctor</span><strong>${esc(b.doctorName)}</strong></div>
              <div class="visit-fact"><span>Fee</span><strong>${money(b.fee)} at clinic</strong></div>
            </div>
            <div class="info-note">${icon('map-pin')}<span>${esc(c.address)}<br><a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}" style="font-weight:700;color:var(--accent-ink)">${esc(c.phone)}</a> · ${mapsLink(c, 'Directions', 'inline-map-link')}</span></div>
            <div class="queue-actions">
              <button class="btn btn-outline btn-sm" type="button" data-action="cancel-booking" data-id="${b.id}">Cancel token</button>
              <a class="btn btn-ghost btn-sm" href="#/clinic/${c.id}">Clinic details ${icon('arrow-right')}</a>
            </div>
          </section>
        </div>
        <aside class="queue-side">
          <div class="qr-card"><h3>Share this live view</h3><p>Scan to open this token on another device</p><div class="qr-box js-qr" data-qr="${esc(pageUrl('#/queue/' + b.id))}"></div><span class="qr-link">${icon('qr')} ${esc(b.clinicName)}</span></div>
          <div class="reminder-card">
            <div class="reminder-row"><div><strong>Remind me before my turn</strong><span>${b.remind ? 'We will flag this page when you are 3rd in line.' : 'Turn reminders are off for this token.'}</span></div><button class="switch" type="button" role="switch" aria-checked="${b.remind}" aria-label="Turn reminders" data-action="toggle-remind" data-id="${b.id}"></button></div>
            ${b.remind ? `<div style="margin-top:11px"><span class="pill ${ahead <= 3 ? 'pill-green' : 'pill-gold'}">${icon(ahead <= 3 ? 'bell' : 'clock')} ${ahead <= 3 ? 'Reminder triggered' : 'Armed · 3rd in line'}</span></div>` : ''}
          </div>
          <div class="panel" style="padding:17px 19px">
            <div class="amenity" style="margin-bottom:8px">${icon('building')} Public facility listing</div>
            <div class="amenity" style="margin-bottom:8px">${icon('wallet')} Demo fee · pay at the front desk</div>
            <div class="amenity">${icon('info')} Demo token · queue is simulated</div>
          </div>
        </aside>
      </div>
      <details class="demo-tools">
        <summary>Prototype controls</summary>
        <p>Open the clinic dashboard in another tab to call patients one by one, or advance this clinic's queue here to watch the patient view update.</p>
        <button class="btn btn-outline btn-sm" type="button" data-action="advance-demo" data-clinic="${c.id}">${icon('play')} Advance queue by one</button>
      </details>
    </div>`, `Live queue — ${b.clinicName} — QueueQR`);
  }

  // ---------- visits ----------
  function renderVisits() {
    document.title = 'My visits — QueueQR';
    const mine = state.bookings.filter((b) => b.mine).sort((a, b) => {
      const aActive = isActiveBooking(a) ? 1 : 0;
      const bActive = isActiveBooking(b) ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      return b.createdAt - a.createdAt;
    });
    const active = mine.filter(isActiveBooking).length;
    const cards = mine.map((b) => {
      const status = statusMeta(b);
      const isQueue = b.mode === 'queue';
      const token = isQueue ? `<div class="visit-token ${status.key === 'cancelled' ? 'cancelled' : ''}">${esc(b.tokenLabel || '—')}</div>` : `<div class="visit-token slot ${status.key === 'cancelled' ? 'cancelled' : ''}">${esc((b.slotTime || 'Slot').split(' ')[0])}<small style="display:block;font-size:8px;font-weight:700;letter-spacing:.04em">${esc((b.slotTime || '').split(' ')[1] || '')}</small></div>`;
      const when = isQueue ? `Joined ${fmtDateTime(b.createdAt)}` : `${fmtDate(b.slotDate)}, ${b.slotTime}`;
      let actions = '';
      if (isQueue && ['waiting', 'serving'].includes(status.key)) {
        actions = `<a class="btn btn-primary" href="#/queue/${b.id}">Track live ${icon('arrow-right')}</a><button class="btn btn-ghost" type="button" data-action="cancel-booking" data-id="${b.id}">Cancel</button>`;
      } else if (!isQueue && status.key === 'confirmed') {
        actions = `<a class="btn btn-light" href="#/clinic/${b.clinicId}">View clinic</a><button class="btn btn-ghost" type="button" data-action="cancel-booking" data-id="${b.id}">Cancel</button>`;
      } else {
        actions = `<button class="btn btn-outline" type="button" data-action="open-booking" data-clinic="${b.clinicId}" data-mode="${isQueue ? 'queue' : 'slot'}">Book again</button><a class="btn btn-ghost" href="#/clinic/${b.clinicId}">View clinic</a>`;
      }
      return `<article class="visit-card">
        ${token}
        <div class="visit-main">
          <div class="visit-top"><h3>${esc(b.clinicName)}</h3><span class="pill ${status.cls}">${status.label}</span></div>
          <p class="visit-sub">${esc(b.serviceName)} · ${esc(b.doctorName)}</p>
          <div class="visit-meta">
            <span>${icon(isQueue ? 'clock' : 'calendar')} ${when}</span>
            <span>${icon('map-pin')} ${esc(b.area)}</span>
            <span>${icon('wallet')} ${money(b.fee)} at clinic</span>
            <span>${icon('qr')} ${esc(b.ref)}</span>
          </div>
        </div>
        <div class="visit-actions">${actions}</div>
      </article>`;
    }).join('');

    return pageShell(`<div class="container page">
      <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="#/">Find care</a>${icon('chevron-right')}<span>My visits</span></nav>
      <div class="visits-head">
        <div><span class="eyebrow muted">Your care, in one place</span><h1>My visits</h1><p>${mine.length ? `${active ? active + ' active ' + (active === 1 ? 'booking' : 'bookings') : 'No active bookings'} · live queue tokens and appointment slots are saved on this device.` : 'Track a live token, review an appointment, or book care nearby.'}</p></div>
        <a class="btn btn-primary" href="#/">Find care ${icon('search')}</a>
      </div>
      ${mine.length ? `<div class="visits-list">${cards}</div>` : `<div class="empty-state" style="padding:64px 30px"><span class="empty-icon">${icon('calendar')}</span><h3>No visits yet</h3><p>Join a live queue or book an appointment at a nearby clinic. Your tokens and appointments will appear here.</p><a class="btn btn-primary" href="#/">Explore clinics</a></div>`}
      <div class="info-note" style="margin-top:20px">${icon('info')}<span>This prototype keeps bookings in your browser only. In a real product, visits would sync to your account and the clinic's system.</span></div>
    </div>`, 'My visits — QueueQR');
  }

  // ---------- provider dashboard ----------
  let walkinDraft = null;
  const DASHBOARD_CLINIC_KEY = 'queueqr:dashboard-clinic';

  function storedDashboardClinicId() {
    try {
      const saved = localStorage.getItem(DASHBOARD_CLINIC_KEY);
      if (saved && getClinic(saved)) return saved;
    } catch (err) { /* storage may be unavailable */ }
    return PRIMARY_CLINIC_ID;
  }

  let dashboardClinicId = storedDashboardClinicId();

  function setDashboardClinicId(id) {
    if (!getClinic(id)) return;
    dashboardClinicId = id;
    try { localStorage.setItem(DASHBOARD_CLINIC_KEY, id); } catch (err) { /* storage may be unavailable */ }
  }

  // The dashboard can be opened as #/provider?clinic=<id>. A valid id in the
  // URL wins and is remembered; otherwise the last chosen clinic is restored.
  function getDashboardClinic() {
    const requested = parseRoute().query.get('clinic');
    if (requested && getClinic(requested)) setDashboardClinicId(requested);
    return getClinic(dashboardClinicId) || getClinic(PRIMARY_CLINIC_ID);
  }

  function waitingCountFor(clinicId) {
    const q = getQueue(clinicId);
    return state.bookings.filter((b) => b.clinicId === clinicId && b.mode === 'queue' && b.status !== 'cancelled' && b.token > q.serving).length;
  }

  function todayLabel() {
    return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
  }

  function renderDashboard() {
    document.title = 'Clinic dashboard — QueueQR';
    const clinic = getDashboardClinic();
    const q = getQueue(clinic.id);
    const queueBookings = state.bookings
      .filter((b) => b.clinicId === clinic.id && b.mode === 'queue')
      .sort((a, b) => (a.token || 0) - (b.token || 0));
    const current = queueBookings.find((b) => b.status !== 'cancelled' && b.token === q.serving);
    const waiting = queueBookings.filter((b) => b.status !== 'cancelled' && b.token > q.serving);
    const appointments = state.bookings
      .filter((b) => b.clinicId === clinic.id && b.mode === 'slot' && b.status === 'confirmed')
      .sort((a, b) => (a.slotDate + a.slotTime).localeCompare(b.slotDate + b.slotTime));
    const queueRows = waiting.map((b, i) => {
      const wait = i === 0 ? 'Next' : '~' + (i * q.avgMin) + ' min';
      return `<tr>
        <td class="token-cell">${esc(b.tokenLabel)}</td>
        <td class="patient-cell"><strong>${esc(b.patientName)}</strong><span>${b.source === 'walk-in' ? 'Walk-in' : 'Online booking'} · ${esc(b.ref)}</span></td>
        <td class="muted-cell col-service">${esc(b.serviceName)}<br><span style="font-size:8px;color:var(--muted-2)">${esc(b.doctorName)}</span></td>
        <td class="muted-cell col-wait">${wait}</td>
        <td><span class="pill ${i === 0 ? 'pill-green' : 'pill-gold'}" style="font-size:8px;padding:3px 7px">${i === 0 ? 'Next' : 'Waiting'}</span></td>
        <td class="action-cell"><button class="table-btn ${i === 0 ? 'primary' : ''}" type="button" data-action="call-token" data-clinic="${clinic.id}" data-token="${b.token}" ${q.paused ? 'disabled' : ''}>Call</button></td>
      </tr>`;
    }).join('');
    const appointmentRows = appointments.map((b) => `<div class="appointment-row">
      <div class="appointment-time">${esc(b.slotTime)}</div>
      <div class="appointment-main"><strong>${esc(b.patientName)}</strong><span>${esc(b.serviceName)} · ${esc(b.doctorName)}</span><span>${b.slotDate === todayISO() ? 'Today' : fmtDate(b.slotDate)}</span></div>
      <span class="pill pill-blue">Confirmed</span>
    </div>`).join('');

    return `<div class="dash">
      <aside class="dash-sidebar">
        <a class="dash-brand" href="#/">${brandMark()}<div><strong>QueueQR</strong><span>Clinic workspace</span></div></a>
        <button class="clinic-switcher" type="button" data-action="open-clinic-picker" aria-haspopup="dialog" aria-label="Switch clinic. Current: ${esc(clinic.name)}">
          <span class="mini-logo">${esc(clinic.monogram)}</span>
          <span><strong>${esc(clinic.name)}</strong><span>${esc(clinic.area)} · Bengaluru</span></span>
          ${icon('chevron-down')}
        </button>
        <nav class="dash-nav" aria-label="Clinic dashboard">
          <span class="dash-nav-label">Workspace</span>
          <button type="button" class="active" data-action="scroll-to" data-target="dash-overview">${icon('grid')} Overview</button>
          <button type="button" data-action="scroll-to" data-target="dash-queue">${icon('users')} Live queue <span class="nav-count">${waiting.length}</span></button>
          <button type="button" data-action="scroll-to" data-target="dash-appointments">${icon('calendar')} Appointments</button>
          <button type="button" data-action="scroll-to" data-target="dash-qr">${icon('qr')} Queue QR</button>
          <button type="button" data-action="scroll-to" data-target="dash-settings">${icon('settings')} Settings</button>
        </nav>
        <div class="dash-sidefoot">
          <div class="dash-user"><span class="avatar">FD</span><div><strong>Front desk</strong><span>Clinic admin · demo</span></div></div>
          <a class="patient-view-link" href="#/">${icon('logout')}<span>Patient view</span></a>
        </div>
      </aside>
      <div class="dash-main">
        <div id="dash-overview" class="dash-top">
          <div><span class="eyebrow muted">Clinic dashboard</span><h1>Today at ${esc(clinic.short)}</h1><p>${todayLabel()} · ${esc(clinic.address)} · public listing · demo queue</p></div>
          <div class="dash-top-actions">
            <button class="btn btn-light dash-switch-btn" type="button" data-action="open-clinic-picker">${icon('building')} Switch clinic</button>
            ${themeToggleHTML()}
            <button class="btn btn-light" type="button" data-action="open-walkin">${icon('plus')} Add walk-in</button>
            <a class="btn btn-primary" href="#/">${icon('user')} Patient view</a>
          </div>
        </div>
        <div class="stat-grid">
          <div class="stat-card"><div class="stat-label">In queue ${icon('users')}</div><div class="stat-value">${waiting.length}</div><div class="stat-foot ${waiting.length ? 'green' : ''}">${waiting.length ? waiting.length + ' waiting for a turn' : 'Queue is clear'}</div></div>
          <div class="stat-card"><div class="stat-label">Now serving ${icon('bell')}</div><div class="stat-value">${clinic.prefix}-${q.serving}</div><div class="stat-foot">${current ? esc(current.patientName) : 'Walk-in patient'}</div></div>
          <div class="stat-card"><div class="stat-label">Avg consult ${icon('clock')}</div><div class="stat-value">${q.avgMin}<small>min</small></div><div class="stat-foot">Used for live wait estimates</div></div>
          <div class="stat-card"><div class="stat-label">Seen today ${icon('check-circle')}</div><div class="stat-value">${q.servedToday}</div><div class="stat-foot green">${q.paused ? 'Queue paused' : 'Queue running normally'}</div></div>
        </div>
        <div class="dash-grid">
          <div class="dash-col">
            <section class="current-card">
              <div class="current-top"><span class="label"><span class="live-dot"></span> Now serving</span><span class="pill ${q.paused ? 'pill-gold' : 'pill-dark'}">${q.paused ? 'Queue paused' : 'Live'}</span></div>
              <div class="current-main">
                <div><div class="current-token">${clinic.prefix}-${q.serving}</div><div class="current-patient">${current ? `Patient: <strong>${esc(current.patientName)}</strong> · ${esc(current.serviceName)}` : 'Walk-in patient · not checked in'}</div></div>
                <div class="current-queue"><strong>${waiting.length}</strong><span>waiting after this</span></div>
              </div>
              <div class="current-actions">
                <button class="btn btn-teal" type="button" data-action="call-next" data-clinic="${clinic.id}" ${waiting.length === 0 || q.paused ? 'disabled' : ''}>${icon('arrow-right')} Call next patient</button>
                <button class="btn btn-ghost" type="button" data-action="no-show" data-clinic="${clinic.id}" ${!current ? 'disabled' : ''}>Mark no-show</button>
                <button class="btn btn-ghost" type="button" data-action="toggle-pause" data-clinic="${clinic.id}">${icon(q.paused ? 'play' : 'pause')} ${q.paused ? 'Resume queue' : 'Pause queue'}</button>
              </div>
            </section>
            <section class="queue-panel" id="dash-queue">
              <div class="panel-head-pad"><div><h2>Upcoming queue</h2><p>${waiting.length ? waiting.length + ' patients waiting · average ' + q.avgMin + ' min per consult' : 'New tokens will appear here'}</p></div><button class="btn btn-light btn-sm" type="button" data-action="open-walkin">${icon('plus')} Walk-in</button></div>
              <div class="queue-table-wrap">
                <table class="queue-table">
                  <thead><tr><th>Token</th><th>Patient</th><th class="col-service">Service</th><th class="col-wait">Est. wait</th><th>Status</th><th aria-label="Actions"></th></tr></thead>
                  <tbody>${queueRows || `<tr><td colspan="6"><div class="table-empty">${q.paused ? 'The queue is paused. Resume it to call the next patient.' : 'The queue is clear. Add a walk-in or share the queue QR to receive new tokens.'}</div></td></tr>`}</tbody>
                </table>
              </div>
            </section>
            <section class="appointments-panel" id="dash-appointments">
              <div class="panel-head-pad"><div><h2>Scheduled appointments</h2><p>Fixed slots booked online</p></div><span class="pill pill-blue">${appointments.length} upcoming</span></div>
              ${appointmentRows || `<div class="table-empty">No appointment slots booked yet. Patients can reserve a slot from the clinic page.</div>`}
            </section>
          </div>
          <div class="dash-side">
            <section class="qr-panel" id="dash-qr">
              <h2>Queue QR</h2><p>Patients scan this to join the live queue</p>
              <div class="qr-box js-qr" data-qr="${esc(pageUrl('#/clinic/' + clinic.id + '?join=1'))}"></div>
              <button class="btn btn-light" type="button" data-action="copy-link" data-url="${esc(pageUrl('#/clinic/' + clinic.id + '?join=1'))}">${icon('copy')} Copy patient link</button>
            </section>
            <section class="settings-panel" id="dash-settings">
              <h2>Queue settings</h2>
              <div class="setting-row"><div><strong>Average consult</strong><span>Drives the ETA patients see</span></div><div class="stepper"><button type="button" data-action="avg-down" data-clinic="${clinic.id}" aria-label="Decrease average consult">${icon('minus')}</button><strong>${q.avgMin} min</strong><button type="button" data-action="avg-up" data-clinic="${clinic.id}" aria-label="Increase average consult">${icon('plus')}</button></div></div>
              <div class="setting-row"><div><strong>Queue status</strong><span>${q.paused ? 'Patients see a paused notice' : 'Patients can join and track'}</span></div><button class="switch" type="button" role="switch" aria-checked="${q.paused}" aria-label="Pause queue" data-action="toggle-pause" data-clinic="${clinic.id}"></button></div>
              <div class="setting-row"><div><strong>Token prefix</strong><span>Shown on every patient token</span></div><span class="pill token-prefix">${clinic.prefix}-</span></div>
              <button class="dash-reset" type="button" data-action="reset-demo">Reset all demo data</button>
            </section>
          </div>
        </div>
        <p style="margin-top:18px;font-size:9.5px;color:var(--muted-2)">Prototype clinic workspace · changes sync live to patient tabs on this browser.</p>
      </div>
    </div>`;
  }

  function openClinicPicker() {
    const selected = getDashboardClinic();
    const clinics = [...CLINICS].sort((a, b) => {
      if (a.id === selected.id) return -1;
      if (b.id === selected.id) return 1;
      return a.name.localeCompare(b.name);
    });
    const options = clinics.map((c) => {
      const count = waitingCountFor(c.id);
      const current = c.id === selected.id;
      const haystack = [c.name, c.short, c.area, c.type, ...(c.departments || [])].join(' ').toLowerCase();
      return `<button class="clinic-picker-option${current ? ' is-current' : ''}" type="button" data-action="pick-dashboard-clinic" data-clinic="${esc(c.id)}" data-search="${esc(haystack)}"${current ? ' aria-current="true"' : ''}>
        <span class="clinic-picker-mark">${esc(c.monogram)}</span>
        <span class="clinic-picker-copy"><strong>${esc(c.name)}</strong><span>${esc(c.area)} · ${esc(c.type)}</span></span>
        <span class="clinic-picker-end">${count ? `<span class="clinic-picker-wait">${count} waiting</span>` : ''}${current ? `<span class="clinic-picker-check">${icon('check')}<span class="sr-only">Current clinic</span></span>` : icon('chevron-right')}</span>
      </button>`;
    }).join('');
    $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop">
      <section class="modal clinic-picker-modal" role="dialog" aria-modal="true" aria-labelledby="clinic-picker-title">
        <div class="modal-head">
          <div><div class="modal-kicker">Clinic workspace</div><h2 id="clinic-picker-title">Switch hospital or clinic</h2><p>Choose the facility this dashboard manages. Each clinic keeps its own live queue.</p></div>
          <button class="modal-close" type="button" data-action="close-modal" aria-label="Close clinic picker">${icon('x')}</button>
        </div>
        <div class="modal-body">
          <div class="field">
            <label for="clinic-picker-search">Search clinics</label>
            <input id="clinic-picker-search" type="search" placeholder="Search by clinic, area or speciality…" autocomplete="off" data-clinic-picker-search>
          </div>
          <div class="clinic-picker-list">${options}</div>
          <p class="clinic-picker-empty" id="clinic-picker-empty" hidden>No clinics match that search.</p>
        </div>
      </section>
    </div>`;
    document.body.classList.add('modal-open');
    setTimeout(() => { const input = $('#clinic-picker-search'); if (input) input.focus({ preventScroll: true }); }, 80);
  }

  function pickDashboardClinic(id) {
    const clinic = getClinic(id);
    if (!clinic) return;
    const changed = clinic.id !== getDashboardClinic().id;
    closeModal();
    if (!changed) return;
    setDashboardClinicId(clinic.id);
    const target = '#/provider?clinic=' + encodeURIComponent(clinic.id);
    if (location.hash === target) renderCurrent();
    else location.hash = target;
    toast(`Switched dashboard to ${clinic.short}.`);
  }

  function openWalkin() {
    const clinic = getDashboardClinic();
    walkinDraft = { clinicId: clinic.id, serviceId: clinic.services[0].id, doctorId: clinic.doctors[0].id, name: '', phone: '' };
    renderWalkinModal();
  }

  function renderWalkinModal() {
    if (!walkinDraft) return;
    const clinic = getClinic(walkinDraft.clinicId);
    const q = getQueue(clinic.id);
    const service = clinic.services.find((s) => s.id === walkinDraft.serviceId) || clinic.services[0];
    const staff = doctorsFor(clinic, service);
    let doctor = staff.find((d) => d.id === walkinDraft.doctorId);
    if (!doctor) { doctor = staff[0]; walkinDraft.doctorId = doctor.id; }
    const serviceOptions = clinic.services.map((s) => `<option value="${s.id}" ${s.id === service.id ? 'selected' : ''}>${esc(s.name)} · ${money(s.fee)}</option>`).join('');
    const doctorOptions = staff.map((d) => `<option value="${d.id}" ${d.id === doctor.id ? 'selected' : ''}>${esc(d.name)}</option>`).join('');
    $('#modal-root').innerHTML = `<div class="modal-backdrop" data-action="modal-backdrop">
      <form class="modal narrow" data-form="walkin" role="dialog" aria-modal="true" aria-labelledby="walkin-title">
        <div class="modal-head"><div><div class="modal-kicker">Front desk</div><h2 id="walkin-title">Add a walk-in patient</h2><p>${esc(clinic.name)} · queue ${clinic.prefix}-${q.serving} now serving</p></div><button class="modal-close" type="button" data-action="close-modal" aria-label="Close">${icon('x')}</button></div>
        <div class="modal-body">
          <div class="field"><label for="walkin-name">Patient name</label><input id="walkin-name" type="text" value="${esc(walkinDraft.name)}" placeholder="Full name" data-walkin-input="name"></div>
          <div class="field"><label for="walkin-phone">Mobile number (optional)</label><input id="walkin-phone" type="tel" value="${esc(walkinDraft.phone)}" placeholder="10-digit mobile" data-walkin-input="phone" inputmode="numeric"></div>
          <div class="field"><label for="walkin-service">Service</label><select id="walkin-service" data-walkin-service>${serviceOptions}</select></div>
          <div class="field"><label for="walkin-doctor">Doctor</label><select id="walkin-doctor" data-walkin-doctor>${doctorOptions}</select></div>
          <div class="booking-preview"><span class="preview-token">${clinic.prefix}-${q.lastIssued + 1}</span><div><strong>Next token</strong><span>${Math.max(0, q.lastIssued - q.serving)} people currently ahead</span></div><span class="preview-wait">${q.paused ? 'Paused' : '~' + (Math.max(0, q.lastIssued - q.serving) * q.avgMin) + ' min'}</span></div>
          <div class="error-text" id="walkin-error" role="alert"></div>
          <p class="modal-note">The token will appear in the live queue immediately.</p>
        </div>
        <div class="modal-foot"><button class="btn btn-light" type="button" data-action="close-modal">Cancel</button><button class="btn btn-primary" type="submit">Issue token ${icon('arrow-right')}</button></div>
      </form>
    </div>`;
    document.body.classList.add('modal-open');
    setTimeout(() => { const input = $('#walkin-name'); if (input) input.focus({ preventScroll: true }); }, 80);
  }

  function createWalkin() {
    if (!walkinDraft) return;
    const clinic = getClinic(walkinDraft.clinicId);
    const name = walkinDraft.name.trim();
    if (name.length < 2) {
      const error = $('#walkin-error');
      if (error) { error.textContent = 'Please enter the patient name.'; error.classList.add('show'); }
      return;
    }
    const service = clinic.services.find((s) => s.id === walkinDraft.serviceId) || clinic.services[0];
    const doctor = clinic.doctors.find((d) => d.id === walkinDraft.doctorId) || clinic.doctors[0];
    const q = getQueue(clinic.id);
    const token = q.lastIssued + 1;
    q.lastIssued = token;
    q.updatedAt = Date.now();
    const booking = {
      id: uid('wl'), ref: 'QQ-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      clinicId: clinic.id, clinicName: clinic.name, area: clinic.area,
      serviceId: service.id, serviceName: service.name, doctorId: doctor.id, doctorName: doctor.name,
      mode: 'queue', token, tokenLabel: clinic.prefix + '-' + token, fee: service.fee,
      patientName: name, phone: walkinDraft.phone.trim(), createdAt: Date.now(),
      aheadAtBooking: Math.max(0, token - q.serving - 1), remind: false,
      status: 'waiting', mine: false, source: 'walk-in', slotDate: null, slotTime: null
    };
    state.bookings.unshift(booking);
    persist();
    closeModal();
    renderCurrent();
    toast(`${booking.tokenLabel} issued to ${name}.`);
  }

  // ---------- queue actions ----------
  function callNextPatient(clinicId) {
    const q = getQueue(clinicId);
    if (q.paused) { toast('Resume the queue before calling the next patient.', 'error'); return; }
    const clinic = getClinic(clinicId);
    const waiting = state.bookings
      .filter((b) => b.clinicId === clinicId && b.mode === 'queue' && b.status !== 'cancelled' && b.token > q.serving)
      .sort((a, b) => a.token - b.token);
    const next = waiting[0];
    q.serving = next ? next.token : q.serving + 1;
    q.servedToday += 1;
    q.updatedAt = Date.now();
    persist();
    renderCurrent();
    toast(`Now serving ${clinic.prefix}-${q.serving}${next ? ' · ' + next.patientName : ''}.`);
  }

  function callSpecificToken(clinicId, token) {
    const q = getQueue(clinicId);
    if (q.paused) { toast('Resume the queue before calling patients.', 'error'); return; }
    const clinic = getClinic(clinicId);
    const booking = state.bookings.find((b) => b.clinicId === clinicId && b.mode === 'queue' && b.token === token && b.status !== 'cancelled');
    if (!booking) return;
    q.serving = token;
    q.servedToday += 1;
    q.updatedAt = Date.now();
    persist();
    renderCurrent();
    toast(`Now serving ${clinic.prefix}-${token} · ${booking.patientName}.`);
  }

  function markNoShow(clinicId) {
    const q = getQueue(clinicId);
    const clinic = getClinic(clinicId);
    const current = state.bookings.find((b) => b.clinicId === clinicId && b.mode === 'queue' && b.status !== 'cancelled' && b.token === q.serving);
    if (!current) { toast('No checked-in patient at the desk right now.', 'error'); return; }
    current.status = 'cancelled';
    const waiting = state.bookings
      .filter((b) => b.clinicId === clinicId && b.mode === 'queue' && b.status !== 'cancelled' && b.token > q.serving)
      .sort((a, b) => a.token - b.token);
    const next = waiting[0];
    q.serving = next ? next.token : q.serving + 1;
    q.servedToday += 1;
    q.updatedAt = Date.now();
    persist();
    renderCurrent();
    toast(`${current.tokenLabel} marked as no-show. Now serving ${clinic.prefix}-${q.serving}.`);
  }

  function advanceDemo(clinicId) {
    callNextPatient(clinicId);
  }

  function togglePause(clinicId) {
    const q = getQueue(clinicId);
    q.paused = !q.paused;
    q.updatedAt = Date.now();
    persist();
    renderCurrent();
    toast(q.paused ? 'Queue paused. Patients will see a paused notice.' : 'Queue resumed. Patients can track their turn again.');
  }

  function changeAvg(clinicId, delta) {
    const q = getQueue(clinicId);
    q.avgMin = clamp(q.avgMin + delta, 3, 20);
    q.updatedAt = Date.now();
    persist();
    renderCurrent();
  }

  function cancelBooking(id) {
    const booking = state.bookings.find((b) => b.id === id);
    if (!booking) return;
    const isServing = booking.mode === 'queue' && liveStatus(booking) === 'serving';
    const question = isServing
      ? 'You are currently being called. Cancel this token anyway?'
      : 'Cancel this booking? You can book again at any time.';
    if (!window.confirm(question)) return;
    booking.status = 'cancelled';
    persist();
    renderCurrent();
    toast(booking.mode === 'slot' ? 'Appointment cancelled.' : 'Token cancelled.');
  }

  function toggleReminder(id) {
    const booking = state.bookings.find((b) => b.id === id);
    if (!booking) return;
    booking.remind = !booking.remind;
    persist();
    renderCurrent();
    toast(booking.remind ? 'Reminder on. We will flag your page at 3rd in line.' : 'Reminder turned off.');
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* fall through */ }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (err) { return false; }
  }

  function resetDemo() {
    if (!window.confirm('Reset the prototype? This clears your demo bookings and restores the seed queue.')) return;
    state = defaultState();
    dashboardClinicId = PRIMARY_CLINIC_ID;
    try { localStorage.removeItem(DASHBOARD_CLINIC_KEY); } catch (err) { /* storage may be unavailable */ }
    persist();
    closeModal();
    if (location.hash === '#/' || location.hash === '') {
      renderCurrent();
    } else {
      location.hash = '#/';
    }
    const clinic = getClinic(PRIMARY_CLINIC_ID);
    toast(`Demo data reset. ${clinic.short} is back to ${clinic.prefix}-${QUEUE_SEED[PRIMARY_CLINIC_ID].serving}.`);
  }

  // ---------- toasts, QR & router ----------
  function toast(message, type = '') {
    const root = $('#toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.innerHTML = icon(type === 'error' ? 'alert' : 'check-circle') + '<span>' + esc(message) + '</span>';
    root.appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  function setupQRCodes() {
    $$('.js-qr').forEach((el) => {
      const text = el.dataset.qr;
      if (!text) return;
      el.innerHTML = '';
      if (typeof window.QRCode === 'function') {
        try {
          new window.QRCode(el, {
            text,
            width: 280,
            height: 280,
            colorDark: '#1C1917',
            colorLight: '#ffffff',
            correctLevel: window.QRCode.CorrectLevel.M
          });
        } catch (err) {
          el.innerHTML = '<span class="qr-fallback">QR could not be generated.</span>';
        }
      } else {
        el.innerHTML = '<span class="qr-fallback">QR library not loaded.</span>';
      }
    });
  }

  function parseRoute() {
    const raw = (location.hash || '#/').slice(1) || '/';
    const [pathPart, queryPart] = raw.split('?');
    const path = pathPart.startsWith('/') ? pathPart : '/' + pathPart;
    return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(queryPart || '') };
  }

  function navigate(hash) {
    if (location.hash === hash) renderCurrent();
    else location.hash = hash;
  }

  let lastPath = null;
  let lastJoinKey = '';

  function renderCurrent() {
    const route = parseRoute();
    let html = '';
    let title = '';
    if (route.path === '/' || route.path === '') {
      html = pageShell(renderHome());
    } else if (route.parts[0] === 'clinic' && route.parts[1]) {
      html = renderClinicPage(route.parts[1]);
    } else if (route.parts[0] === 'queue' && route.parts[1]) {
      html = renderQueuePage(route.parts[1]);
    } else if (route.parts[0] === 'visits') {
      html = renderVisits();
    } else if (route.parts[0] === 'provider') {
      html = renderDashboard();
    } else {
      html = notFoundPage();
    }
    $('#app').innerHTML = html;
    if ((route.path === '/' || route.path === '') && $('#provider-grid')) refreshProviderArea();
    const routeChanged = route.path !== lastPath;
    lastPath = route.path;
    if (routeChanged) {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    setupQRCodes();

    if (route.parts[0] === 'clinic' && route.parts[1] && route.query.get('join') === '1' && lastJoinKey !== location.hash) {
      lastJoinKey = location.hash;
      setTimeout(() => openBooking(route.parts[1], 'queue'), 60);
    }
    if (pendingScroll) {
      const targetId = pendingScroll;
      pendingScroll = null;
      setTimeout(() => {
        const target = document.getElementById(targetId);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
    if (flash) {
      const message = flash;
      flash = null;
      setTimeout(() => toast(message), 120);
    }
  }

  // ---------- events ----------
  document.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    const action = el.dataset.action;
    if (action === 'modal-backdrop') {
      if (event.target === el) closeModal();
      return;
    }
    event.preventDefault();
    switch (action) {
      case 'scroll-to': {
        const target = document.getElementById(el.dataset.target);
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          pendingScroll = el.dataset.target;
          if (parseRoute().path !== '/') navigate('#/');
        }
        break;
      }
      case 'pick-dept': {
        closeSearchSuggestions();
        homeFilters.dept = el.dataset.dept || 'All';
        homeFilters.q = '';
        const search = $('[data-form="hero-search"] input[name="q"]');
        if (search) search.value = '';
        if ($('#provider-grid')) {
          refreshProviderArea();
          const target = document.getElementById('providers');
          if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          pendingScroll = 'providers';
          navigate('#/');
        }
        break;
      }
      case 'toggle-filter': {
        const key = el.dataset.filter;
        if (key) homeFilters[key] = !homeFilters[key];
        refreshProviderArea();
        break;
      }
      case 'clear-filters': {
        closeSearchSuggestions();
        homeFilters.q = '';
        homeFilters.dept = 'All';
        homeFilters.openNow = false;
        homeFilters.affordable = false;
        homeFilters.shortWait = false;
        homeFilters.sort = 'recommended';
        const search = $('[data-form="hero-search"] input[name="q"]');
        if (search) search.value = '';
        const sort = $('#sort-select');
        if (sort) sort.value = 'recommended';
        refreshProviderArea();
        break;
      }
      case 'quick-search': {
        closeSearchSuggestions();
        homeFilters.q = el.dataset.q || '';
        homeFilters.dept = 'All';
        const search = $('[data-form="hero-search"] input[name="q"]');
        if (search) search.value = homeFilters.q;
        refreshProviderArea();
        const target = document.getElementById('providers');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'pick-suggestion': selectSearchSuggestion(el); break;
      case 'open-location': openLocationModal(); break;
      case 'pick-location': {
        const next = el.dataset.location;
        if (LOCATIONS.some((l) => l.name === next)) {
          state.location = next;
          persist();
          closeModal();
          renderCurrent();
          toast(next === 'All Bengaluru' ? 'Showing all listed facilities across Bengaluru.' : `Showing care near ${next}.`);
        }
        break;
      }
      case 'open-booking': {
        openBooking(el.dataset.clinic, el.dataset.mode || 'queue', { doctorId: el.dataset.doctor || null });
        break;
      }
      case 'close-modal': closeModal(); break;
      case 'booking-mode': {
        if (!bookingDraft) break;
        bookingDraft.mode = el.dataset.mode;
        renderBookingModal();
        break;
      }
      case 'slot-day': {
        if (!bookingDraft) break;
        bookingDraft.slotDay = Number(el.dataset.day || 0);
        $$('[data-action="slot-day"]').forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.day) === bookingDraft.slotDay));
        updateSlotSummary();
        break;
      }
      case 'slot-time': {
        if (!bookingDraft) break;
        bookingDraft.slotTime = el.dataset.time;
        $$('[data-action="slot-time"]').forEach((btn) => btn.classList.toggle('active', btn.dataset.time === bookingDraft.slotTime));
        updateSlotSummary();
        break;
      }
      case 'cancel-booking': cancelBooking(el.dataset.id); break;
      case 'toggle-remind': toggleReminder(el.dataset.id); break;
      case 'open-clinic-picker': openClinicPicker(); break;
      case 'pick-dashboard-clinic': pickDashboardClinic(el.dataset.clinic); break;
      case 'advance-demo': advanceDemo(el.dataset.clinic); break;
      case 'call-next': callNextPatient(el.dataset.clinic); break;
      case 'call-token': callSpecificToken(el.dataset.clinic, Number(el.dataset.token)); break;
      case 'no-show': markNoShow(el.dataset.clinic); break;
      case 'toggle-pause': togglePause(el.dataset.clinic || getDashboardClinic().id); break;
      case 'avg-down': changeAvg(el.dataset.clinic || getDashboardClinic().id, -1); break;
      case 'avg-up': changeAvg(el.dataset.clinic || getDashboardClinic().id, 1); break;
      case 'open-walkin': openWalkin(); break;
      case 'copy-link': {
        copyText(el.dataset.url || '').then((ok) => toast(ok ? 'Patient link copied to clipboard.' : 'Could not copy the link.'));
        break;
      }
      case 'reset-demo': resetDemo(); break;
      case 'info': toast(el.dataset.message || 'QueueQR demo prototype.'); break;
      case 'toggle-theme': toggleTheme(); break;
      default: break;
    }
  });

  function updateSlotSummary() {
    if (!bookingDraft) return;
    const summary = $('#slot-summary');
    if (!summary) return;
    summary.textContent = bookingDraft.slotTime
      ? fmtDate(addDaysISO(bookingDraft.slotDay)) + ', ' + bookingDraft.slotTime
      : 'Choose a day and time';
  }

  document.addEventListener('submit', (event) => {
    const form = event.target.closest('form[data-form]');
    if (!form) return;
    event.preventDefault();
    if (form.dataset.form === 'hero-search') {
      closeSearchSuggestions();
      const data = new FormData(form);
      homeFilters.q = String(data.get('q') || '');
      homeFilters.dept = 'All';
      if ($('#provider-grid')) {
        refreshProviderArea();
        const target = document.getElementById('providers');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        pendingScroll = 'providers';
        navigate('#/');
      }
    } else if (form.dataset.form === 'booking') {
      createBooking();
    } else if (form.dataset.form === 'walkin') {
      createWalkin();
    }
  });

  document.addEventListener('change', (event) => {
    const t = event.target;
    if (t.matches('[data-sort]')) {
      homeFilters.sort = t.value;
      refreshProviderArea();
      return;
    }
    if (t.matches('[data-draft]') && bookingDraft) {
      const clinic = getClinic(bookingDraft.clinicId);
      if (t.dataset.draft === 'service') {
        bookingDraft.serviceId = t.value;
        const service = clinic.services.find((s) => s.id === t.value) || clinic.services[0];
        const doctor = doctorsFor(clinic, service)[0];
        bookingDraft.doctorId = doctor.id;
        renderBookingModal();
      } else if (t.dataset.draft === 'doctor') {
        bookingDraft.doctorId = t.value;
        renderBookingModal();
      }
      return;
    }
    if (t.matches('[data-walkin-service]') && walkinDraft) {
      const clinic = getClinic(walkinDraft.clinicId);
      walkinDraft.serviceId = t.value;
      const service = clinic.services.find((s) => s.id === t.value) || clinic.services[0];
      walkinDraft.doctorId = doctorsFor(clinic, service)[0].id;
      renderWalkinModal();
      return;
    }
    if (t.matches('[data-walkin-doctor]') && walkinDraft) {
      walkinDraft.doctorId = t.value;
    }
  });

  document.addEventListener('input', (event) => {
    const t = event.target;
    if (t.matches('#clinic-picker-search')) {
      const needle = t.value.trim().toLowerCase();
      let visible = 0;
      $$('.clinic-picker-option').forEach((option) => {
        const show = !needle || option.dataset.search.includes(needle);
        option.hidden = !show;
        if (show) visible += 1;
      });
      const empty = $('#clinic-picker-empty');
      if (empty) empty.hidden = visible > 0;
      return;
    }
    if (t.matches('#location-search')) {
      const needle = t.value.trim().toLowerCase();
      let visible = 0;
      $$('.location-option').forEach((option) => {
        const haystack = (option.dataset.location + ' ' + (option.dataset.detail || '')).toLowerCase();
        const show = !needle || haystack.includes(needle);
        option.hidden = !show;
        if (show) visible += 1;
      });
      const empty = $('#location-empty');
      if (empty) empty.hidden = visible > 0;
      return;
    }
    if (t.matches('[data-form="hero-search"] input[name="q"]')) {
      homeFilters.q = t.value;
      refreshProviderArea();
      renderSearchSuggestions();
      return;
    }
    if (t.matches('[data-draft-input]') && bookingDraft) {
      bookingDraft[t.dataset.draftInput] = t.value;
      return;
    }
    if (t.matches('[data-walkin-input]') && walkinDraft) {
      walkinDraft[t.dataset.walkinInput] = t.value;
    }
  });

  document.addEventListener('keydown', (event) => {
    const t = event.target;
    if (t && t.matches && t.matches('#hero-search-input')) {
      const panel = $('#search-suggestions');
      const options = $$('.search-suggestion-option');
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!panel || panel.hidden) renderSearchSuggestions();
        const count = $$('.search-suggestion-option').length;
        if (count) setActiveSearchSuggestion(event.key === 'ArrowDown' ? searchSuggestionIndex + 1 : (searchSuggestionIndex < 0 ? count - 1 : searchSuggestionIndex - 1));
        return;
      }
      if (event.key === 'Enter' && panel && !panel.hidden && searchSuggestionIndex >= 0 && options[searchSuggestionIndex]) {
        event.preventDefault();
        selectSearchSuggestion(options[searchSuggestionIndex]);
        return;
      }
      if (event.key === 'Escape' && panel && !panel.hidden) {
        event.preventDefault();
        closeSearchSuggestions();
        return;
      }
    }
    if (event.key === 'Escape' && $('#modal-root').children.length) closeModal();
  });

  document.addEventListener('focusin', (event) => {
    const t = event.target;
    if (t && t.matches && t.matches('#hero-search-input')) renderSearchSuggestions();
  });

  document.addEventListener('focusout', (event) => {
    const t = event.target;
    if (!t || !t.closest || !t.closest('.search-wrap')) return;
    const next = event.relatedTarget;
    if (!next || !next.closest || !next.closest('.search-wrap')) closeSearchSuggestions();
  });

  // cross-tab live sync
  if (channel) {
    channel.onmessage = () => {
      state = loadState();
      if (!$('#modal-root').children.length) renderCurrent();
    };
  }
  window.addEventListener('storage', (event) => {
    if (event.key === THEME_KEY) {
      applyTheme(event.newValue === 'light' ? 'light' : 'dark', false);
      return;
    }
    if (event.key !== STORAGE_KEY) return;
    state = loadState();
    if (!$('#modal-root').children.length) renderCurrent();
  });

  window.addEventListener('hashchange', renderCurrent);
  renderCurrent();
})();
