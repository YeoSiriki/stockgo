const UNITS = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
const TEENS = [
  'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize',
  'dix-sept', 'dix-huit', 'dix-neuf',
];
const TENS = [
  '', '', 'vingt', 'trente', 'quarante', 'cinquante',
  'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt',
];

function convertTens(n: number): string {
  if (n < 10) return UNITS[n];
  if (n < 20) return TEENS[n - 10];

  const ten = Math.floor(n / 10);
  const unit = n % 10;

  if (ten === 7 || ten === 9) {
    if (unit === 0) return `${TENS[ten]}-dix`;
    if (ten === 7 && unit === 1) return `${TENS[ten]}-et-${TEENS[unit]}`;
    return `${TENS[ten]}-${TEENS[unit]}`;
  }

  if (unit === 0) {
    return ten === 8 ? `${TENS[ten]}s` : TENS[ten];
  }

  if (unit === 1 && ten !== 8 && ten < 7) {
    return `${TENS[ten]}-et-un`;
  }

  return `${TENS[ten]}-${UNITS[unit]}`;
}

function convertHundreds(n: number): string {
  const hundred = Math.floor(n / 100);
  const rest = n % 100;

  let result = '';
  if (hundred > 0) {
    result += hundred === 1 ? 'cent' : `${UNITS[hundred]} cent`;
    if (rest === 0 && hundred > 1) result += 's';
    if (rest > 0) result += ' ';
  }
  if (rest > 0) {
    result += convertTens(rest);
  }
  return result;
}

export function numberToFrenchWords(value: number): string {
  const n = Math.round(Math.abs(value));
  if (n === 0) return 'zero';

  const billion = Math.floor(n / 1_000_000_000);
  const million = Math.floor((n % 1_000_000_000) / 1_000_000);
  const thousand = Math.floor((n % 1_000_000) / 1_000);
  const rest = n % 1_000;

  const parts: string[] = [];

  if (billion > 0) {
    parts.push(billion === 1 ? 'un milliard' : `${convertHundreds(billion)} milliards`);
  }
  if (million > 0) {
    parts.push(million === 1 ? 'un million' : `${convertHundreds(million)} millions`);
  }
  if (thousand > 0) {
    parts.push(thousand === 1 ? 'mille' : `${convertHundreds(thousand)} mille`);
  }
  if (rest > 0) {
    parts.push(convertHundreds(rest));
  }

  return parts.join(' ');
}

export function formatAmountInWords(amount: number): string {
  const words = numberToFrenchWords(amount);
  const capitalized = words.charAt(0).toUpperCase() + words.slice(1);
  const formattedNumber = Math.round(amount).toLocaleString('fr-FR').replace(/\u202f/g, ' ');
  return `${capitalized} (${formattedNumber}) FCFA`;
}