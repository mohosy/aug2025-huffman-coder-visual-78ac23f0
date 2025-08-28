var sourceEl = document.getElementById('source');
var buildBtn = document.getElementById('build');
var encodeBtn = document.getElementById('encode');
var decodeBtn = document.getElementById('decode');
var sampleBtn = document.getElementById('sample');
var tableEl = document.getElementById('table');
var encodedEl = document.getElementById('encoded');
var decodedEl = document.getElementById('decoded');
var statsEl = document.getElementById('stats');

var state = null;

buildBtn.onclick = build;
encodeBtn.onclick = encode;
decodeBtn.onclick = decode;
sampleBtn.onclick = function () {
  sourceEl.value = 'mississippi river systems carry repeated symbols in tiny alphabets';
  build();
};

build();

function build() {
  var text = sourceEl.value;
  if (!text) {
    statsEl.textContent = 'Enter some text first.';
    tableEl.innerHTML = '';
    state = null;
    return;
  }

  var freq = new Map();
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    freq.set(ch, (freq.get(ch) || 0) + 1);
  }

  var nodes = [];
  freq.forEach(function (count, ch) {
    nodes.push({ ch: ch, count: count, left: null, right: null });
  });

  if (nodes.length === 1) {
    nodes.push({ ch: null, count: 0, left: null, right: null });
  }

  while (nodes.length > 1) {
    nodes.sort(function (a, b) {
      if (a.count !== b.count) return a.count - b.count;
      return String(a.ch).localeCompare(String(b.ch));
    });

    var a = nodes.shift();
    var b = nodes.shift();
    nodes.push({ ch: null, count: a.count + b.count, left: a, right: b });
  }

  var root = nodes[0];
  var codes = new Map();
  buildCodes(root, '', codes);

  state = { text: text, root: root, codes: codes };
  renderTable(freq, codes);

  statsEl.textContent =
    'Alphabet size=' + freq.size + ', source length=' + text.length + ' chars.';
}

function buildCodes(node, prefix, out) {
  if (!node) return;
  if (node.ch !== null) {
    out.set(node.ch, prefix || '0');
    return;
  }
  buildCodes(node.left, prefix + '0', out);
  buildCodes(node.right, prefix + '1', out);
}

function encode() {
  if (!state) return;
  var bits = '';

  for (var i = 0; i < state.text.length; i++) {
    bits += state.codes.get(state.text[i]);
  }

  encodedEl.value = bits;

  var fixedBits = state.text.length * 8;
  var ratio = bits.length / fixedBits;
  statsEl.textContent =
    'Encoded bits=' + bits.length + ' vs fixed 8-bit=' + fixedBits + ' (ratio=' + ratio.toFixed(3) + ').';
}

function decode() {
  if (!state) return;
  var bits = encodedEl.value.trim();
  if (!bits) {
    decodedEl.value = '';
    return;
  }

  var out = '';
  var node = state.root;

  for (var i = 0; i < bits.length; i++) {
    var b = bits[i];
    if (b !== '0' && b !== '1') continue;

    node = b === '0' ? node.left : node.right;
    if (!node) {
      decodedEl.value = '[decode error: invalid bit path]';
      return;
    }

    if (node.ch !== null) {
      out += node.ch;
      node = state.root;
    }
  }

  decodedEl.value = out;
}

function renderTable(freq, codes) {
  var entries = Array.from(freq.entries()).sort(function (a, b) {
    if (b[1] !== a[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  var html = '<table><thead><tr><th>Char</th><th>Frequency</th><th>Code</th></tr></thead><tbody>';

  for (var i = 0; i < entries.length; i++) {
    var ch = entries[i][0];
    var f = entries[i][1];
    var label = ch === ' ' ? '[space]' : escapeHtml(ch);
    html += '<tr><td>' + label + '</td><td>' + f + '</td><td>' + codes.get(ch) + '</td></tr>';
  }

  html += '</tbody></table>';
  tableEl.innerHTML = html;
}

function escapeHtml(s) {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
