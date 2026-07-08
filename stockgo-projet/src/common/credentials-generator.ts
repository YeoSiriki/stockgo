function getShopPrefix(shopName: string): string {
  const words = shopName.trim().split(/\s+/).filter(Boolean);

  if (words.length <= 1) {
    return (words[0] ?? '').slice(0, 3).toUpperCase().padEnd(3, 'X');
  }

  return (words[0][0] + words[1][0]).toUpperCase();
}

export function buildUsername(shopName: string, sequenceNumber: number): string {
  const prefix = getShopPrefix(shopName);
  const counterLength = 9 - prefix.length;
  const counter = sequenceNumber.toString().padStart(counterLength, '0');
  return `${prefix}${counter}`;
}

export async function generateUniqueUsername(
  shopName: string,
  startSequence: number,
  isTaken: (username: string) => Promise<boolean>,
): Promise<string> {
  let sequence = startSequence;
  let username = buildUsername(shopName, sequence);
  while (await isTaken(username)) {
    sequence += 1;
    username = buildUsername(shopName, sequence);
  }
  return username;
}

export function generateEmployeePassword(lastName: string): string {
  const cleaned = lastName.trim().replace(/[^a-zA-Z]/g, '') || 'XXX';
  const padded = cleaned.padEnd(3, 'x').slice(0, 3);
  const namePart =
    padded.charAt(0).toUpperCase() + padded.slice(1).toLowerCase();

  const specialChars = '!@#$%&*';
  const special = specialChars[Math.floor(Math.random() * specialChars.length)];

  const digitsCount = 4;
  let digits = '';
  for (let i = 0; i < digitsCount; i++) {
    digits += Math.floor(Math.random() * 10).toString();
  }

  const suffix = shuffleString(digits + special);

  return namePart + suffix;
}

function shuffleString(input: string): string {
  const chars = input.split('');
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}