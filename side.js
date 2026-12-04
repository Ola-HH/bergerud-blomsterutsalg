// Åpningstider per ukedag, søndag først. Må stemme med tabellen i index.html.
const tider = [[12, 16], [10, 16], [10, 16], [10, 16], [10, 18], [10, 16], [10, 16]];

// Dager med andre tider enn vanlig, for eksempel arrangementer og jul. Bruk null for stengt.
// Gamle datoer kan stå, de brukes bare når datoen er i dag eller de neste dagene.
const avvik = {
  '2026-11-22': [11, 16],
  '2026-12-05': [11, 16],
};

const oslo = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Oslo' }));
const dag = oslo.getDay();
const time = oslo.getHours();

function tiderFor(dato) {
  const nokkel = dato.toLocaleDateString('sv-SE');
  return nokkel in avvik ? avvik[nokkel] : tider[dato.getDay()];
}

const ukedager = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
const idagTider = tiderFor(oslo);
const apentNa = idagTider !== null && time >= idagTider[0] && time < idagTider[1];

let status;
if (idagTider !== null && time < idagTider[0]) {
  status = `Åpner ${idagTider[0]} i dag`;
} else if (apentNa) {
  status = `Åpent nå til ${idagTider[1]}`;
} else {
  status = 'Stengt nå';
  for (let fram = 1; fram <= 7; fram++) {
    const neste = new Date(oslo);
    neste.setDate(oslo.getDate() + fram);
    const nesteTider = tiderFor(neste);
    if (nesteTider !== null) {
      status = `Åpner ${nesteTider[0]} ${fram === 1 ? 'i morgen' : 'på ' + ukedager[neste.getDay()]}`;
      break;
    }
  }
}
for (const felt of document.querySelectorAll('.idag')) {
  felt.textContent = status;
  felt.classList.toggle('apent', apentNa);
}

for (const rad of document.querySelectorAll('tr[data-dag]')) {
  if (rad.dataset.dag.split(' ').includes(String(dag))) rad.classList.add('i-dag');
}

// Oppslag med sluttdato skjules når datoen er passert
const iDag = oslo.toLocaleDateString('sv-SE');
for (const oppslag of document.querySelectorAll('[data-til]')) {
  if (iDag > oppslag.dataset.til) oppslag.hidden = true;
}

const sesong = document.querySelector('.sesong');

function visSesong(navn) {
  sesong.dataset.sesong = navn;
  for (const knapp of sesong.querySelectorAll('[data-velg]')) {
    knapp.setAttribute('aria-selected', knapp.dataset.velg === navn);
  }
  for (const panel of sesong.querySelectorAll('[data-panel]')) {
    panel.hidden = panel.dataset.panel !== navn;
  }
}

for (const knapp of sesong.querySelectorAll('[data-velg]')) {
  knapp.addEventListener('click', () => visSesong(knapp.dataset.velg));
}

const maned = oslo.getMonth();
visSesong(maned >= 10 ? 'jul' : maned >= 8 ? 'host' : maned >= 5 ? 'sommer' : 'var');

// I november og desember vises «I drivhuset nå» i stedet for det vanlige utvalget. Ellers fjernes julebildene fra bildebåndet
const erJul = maned >= 10;
for (const tekst of document.querySelectorAll('[data-tid]')) {
  tekst.hidden = tekst.dataset.tid !== (erJul ? 'jul' : 'ellers');
}
if (!erJul) {
  for (const bilde of document.querySelectorAll('.jul-bilde')) bilde.remove();
}

// Bildebåndet trenger to like rekker for å kunne rulle uten hopp
const spor = document.querySelector('.band-spor');
for (const bilde of [...spor.children]) {
  const kopi = bilde.cloneNode();
  kopi.alt = '';
  spor.append(kopi);
}

// Trykk på et bilde i båndet for å se det stort i et galleri. Kopiene viser samme bilde som originalen
const bandBilder = [...spor.children];
const antallBilder = bandBilder.length / 2;
const galleri = document.querySelector('.galleri');
const galleriBilde = galleri.querySelector('img');
const galleriTekst = galleri.querySelector('figcaption');
let galleriNr = 0;

function visBilde(nr) {
  galleriNr = (nr + antallBilder) % antallBilder;
  const bilde = bandBilder[galleriNr];
  galleriBilde.src = bilde.src;
  galleriBilde.alt = bilde.alt;
  galleriTekst.textContent = bilde.alt;
}

bandBilder.forEach((bilde, nr) => {
  if (nr < antallBilder) {
    bilde.tabIndex = 0;
    bilde.setAttribute('role', 'button');
  } else {
    bilde.setAttribute('aria-hidden', 'true');
  }
  const apne = () => {
    visBilde(nr % antallBilder);
    galleri.showModal();
  };
  bilde.addEventListener('click', apne);
  bilde.addEventListener('keydown', (hendelse) => {
    if (hendelse.key === 'Enter' || hendelse.key === ' ') {
      hendelse.preventDefault();
      apne();
    }
  });
});

galleri.querySelector('.galleri-lukk').addEventListener('click', () => galleri.close());
galleri.querySelector('.galleri-forrige').addEventListener('click', () => visBilde(galleriNr - 1));
galleri.querySelector('.galleri-neste').addEventListener('click', () => visBilde(galleriNr + 1));
galleri.addEventListener('click', (hendelse) => {
  if (hendelse.target === galleri) galleri.close();
});
galleri.addEventListener('keydown', (hendelse) => {
  if (hendelse.key === 'ArrowLeft') visBilde(galleriNr - 1);
  if (hendelse.key === 'ArrowRight') visBilde(galleriNr + 1);
});

// Sveip til siden på mobil for å bla
let sveipStart = null;
galleri.addEventListener('touchstart', (hendelse) => {
  sveipStart = hendelse.touches[0].clientX;
}, { passive: true });
galleri.addEventListener('touchend', (hendelse) => {
  if (sveipStart === null) return;
  const avstand = hendelse.changedTouches[0].clientX - sveipStart;
  if (Math.abs(avstand) > 50) visBilde(galleriNr + (avstand < 0 ? 1 : -1));
  sveipStart = null;
});

// Siden har tre deler: forsiden, åpningstider og om oss. Menyen oppe til høyre bytter mellom dem
const knapp = document.querySelector('.meny-knapp');
const meny = document.querySelector('.meny');
const deler = [...document.querySelectorAll('.fane')];

function apneMeny(apen) {
  meny.hidden = !apen;
  knapp.setAttribute('aria-expanded', apen);
}

// Viser delen som id-en hører til, og ruller dit. Et arrangement der datoen er passert gir forsiden
// «Åpningstider og adresse» og «Om oss» vises som egne sider, uten det store bildet fra forsiden
const forsideTittel = document.title;
const sideTitler = { besok: 'Åpningstider og adresse', 'om-oss': 'Om oss' };

function visDel(id, rull) {
  let mal = id ? document.getElementById(id) : null;
  if (mal && mal.closest('[data-til]')?.hidden) mal = null;
  const del = mal?.closest('.fane') ?? deler[0];
  for (const d of deler) d.hidden = d !== del;
  const erForsiden = del === deler[0];
  document.body.classList.toggle('egen-side', !erForsiden);
  document.title = erForsiden ? forsideTittel : `${sideTitler[del.id]} | Bergerud Blomsterutsalg`;
  if (!rull) return;
  if (erForsiden && mal && mal !== del) mal.scrollIntoView();
  else scrollTo(0, 0);
}

knapp.hidden = false;
knapp.addEventListener('click', () => apneMeny(meny.hidden));
addEventListener('keydown', (hendelse) => {
  if (hendelse.key === 'Escape' && !meny.hidden) {
    apneMeny(false);
    knapp.focus();
  }
});
addEventListener('click', (hendelse) => {
  if (!meny.hidden && !meny.contains(hendelse.target) && !knapp.contains(hendelse.target)) apneMeny(false);
});

for (const lenke of document.querySelectorAll('a[href^="#"]')) {
  lenke.addEventListener('click', (hendelse) => {
    hendelse.preventDefault();
    const id = lenke.hash.slice(1);
    history.replaceState(null, '', id === 'forsiden' ? location.pathname : lenke.hash);
    apneMeny(false);
    visDel(id, true);
  });
}
addEventListener('hashchange', () => visDel(location.hash.slice(1), true));
visDel(location.hash.slice(1), location.hash.length > 1);
