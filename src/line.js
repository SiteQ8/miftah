// A line as the rules should read it. Two things change, and the length never does,
// so a column still points at the same character of the file.

const blank = (text) => ' '.repeat(text.length);

// Lines that hold a list of what a server allows, where a sign before a name takes it out:
// SSLProtocol all -SSLv3, ssl_ciphers HIGH:!MD5, smtpd_tls_protocols = !SSLv2, Protocol = -SSLv3
const SERVER_LIST = /^\s*(?:SSL(?:Proxy)?(?:Protocol|CipherSuite)|ssl_ciphers|CipherString|(?:Min|Max)?Protocol|ssl[-_.]cipher[-_]?list|\w*tls\w*_(?:protocols|ciphers|cipherlist))\b/i;
const SIGNED = /(?<=^|[\s:,"'=])[!-][A-Za-z0-9][\w.+-]*(?=$|[\s:,;"'])/g;

// The same in a cipher string anywhere else, "DEFAULT:!RC4". Without a colon beside it
// or a word about ciphers on the line, an exclamation mark is only a "not".
const CIPHER_WORD = /cipher|suite|protocol/i;
const EXCLUDED = /(?<=^|[\s:,"'=])![A-Za-z0-9][\w.+-]*(?=$|[\s:,;"'])/g;
const BESIDE_COLON = /(?<=:)![A-Za-z0-9][\w.+-]*(?=$|[\s:,;"'])|(?<=^|[\s,"'=])![A-Za-z0-9][\w.+-]*(?=:)/g;

// sshd_config takes everything after the sign out of the default list.
const SSH_REMOVED = /^(\s*(?:Ciphers|MACs|KexAlgorithms|HostKeyAlgorithms|PubkeyAccepted(?:KeyTypes|Algorithms)|HostbasedAccepted(?:KeyTypes|Algorithms)|CASignatureAlgorithms)[\s=]+)-\S+/i;

// SSL_OP_NO_SSLv3 in C, OP_NO_TLSv1 in Python and Ruby, ~SecurityProtocolType.Ssl3 in C#
const CODE_OFF = /(?:SSL_)?OP_NO_\w+|~\s*(?:\w+\.)*SecurityProtocolType\.\w+/g;

// jdk.tls.disabledAlgorithms=SSLv3, RC4, with a backslash where the list goes on
const JAVA_LIST = /\bdisabledAlgorithms\b.*$/;

// The names of the standard, TLS_RSA_WITH_AES_128_CBC_SHA, with dashes as OpenSSL writes them
const STANDARD_SUITE = /(?<![A-Za-z0-9])(?:TLS|SSL)_(?:[A-Z0-9_]+_WITH_|AES_|CHACHA20_|SM4_)[A-Z0-9_]+(?![A-Za-z0-9_])/g;

export function asUsed(line, goesOn = false) {
  let text = line;
  if (goesOn) return blank(text);
  text = text.replace(JAVA_LIST, blank).replace(CODE_OFF, blank);
  text = text.replace(SSH_REMOVED, (whole, start) => start + blank(whole.slice(start.length)));
  if (SERVER_LIST.test(text)) text = text.replace(SIGNED, blank);
  else text = text.replace(CIPHER_WORD.test(text) ? EXCLUDED : BESIDE_COLON, blank);
  return text.replace(STANDARD_SUITE, (name) => name.replaceAll('_', '-'));
}

// Whether the next line still belongs to a list of disabled algorithms
export function listGoesOn(line, goesOn = false) {
  return (goesOn || JAVA_LIST.test(line)) && /\\\s*$/.test(line);
}
