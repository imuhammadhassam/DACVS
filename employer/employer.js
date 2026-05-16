/** DACVS — Employer / Verifier Dashboard Logic */

let readContract = null;

// ─── Init ─────────────────────────────────────────
async function init() {
  if (!dacvsWeb3.isConfigured()) {
    showBanner('⚙️ Contract not yet deployed. Update js/config.js with your contract address.', 'warning');
    return;
  }
  try {
    // Prioritize MetaMask provider if available so it uses the same network you deployed on
    if (window.ethereum) {
      const provider = new ethers.BrowserProvider(window.ethereum);
      readContract = new ethers.Contract(DACVS_CONFIG.CONTRACT_ADDRESS, DACVS_CONFIG.ABI, provider);
      // Verify contract existence
      provider.getCode(DACVS_CONFIG.CONTRACT_ADDRESS).then(code => {
        if (code === "0x" || code === "0x0") {
          showBanner(`🚨 <strong>Contract not found!</strong> There is no code at address <code>${shortAddr(DACVS_CONFIG.CONTRACT_ADDRESS)}</code> on the current network. Please check your address in <code>config.js</code>.`, 'danger');
        }
      });
    } else {
      const provider = new ethers.JsonRpcProvider(DACVS_CONFIG.RPC_URL);
      readContract = new ethers.Contract(DACVS_CONFIG.CONTRACT_ADDRESS, DACVS_CONFIG.ABI, provider);
    }
  } catch (err) {
    console.error("Failed to initialize provider:", err);
  }

  // Check URL params for direct verification link
  checkURLParams();
  renderHistory();
}

function showBanner(msg, type) {
  const el = document.querySelector('.verify-hero');
  if (!el) return;
  el.insertAdjacentHTML('beforeend', `
    <div class="alert alert-${type}" style="max-width:560px;margin:16px auto 0;text-align:left">
      ${msg}
    </div>`);
}

// ─── Tab Switching ─────────────────────────────────
function switchTab(tab) {
  document.getElementById('tab-id').classList.toggle('active', tab === 'id');
  document.getElementById('tab-hash').classList.toggle('active', tab === 'hash');
  document.getElementById('tab-file').classList.toggle('active', tab === 'file');
  document.getElementById('method-id').style.display   = tab === 'id'   ? '' : 'none';
  document.getElementById('method-hash').style.display = tab === 'hash' ? '' : 'none';
  document.getElementById('method-file').style.display = tab === 'file' ? '' : 'none';
}

function showSection(name, el) {
  ['verify','history'].forEach(s => {
    document.getElementById('sec-' + s).style.display = s === name ? '' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  if (name === 'history') renderHistory();
}

// ─── Verify by ID ─────────────────────────────────
async function verifyById() {
  const id = parseInt(document.getElementById('v-cert-id').value);
  if (!id || id < 1) { showToast('Please enter a valid certificate ID.', 'warning'); return; }

  const btn = document.getElementById('verify-id-btn');
  btn.disabled = true; btn.textContent = '⏳ Verifying...';

  const el = document.getElementById('result-id');
  el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:16px 0;color:var(--text-3)">
    <div class="loading-spinner" style="width:24px;height:24px;border-width:2px"></div> Querying blockchain...
  </div>`;

  try {
    if (!readContract) throw new Error('Contract not connected. Check your network.');
    const result = await readContract.verifyCertificate(id);
    // In ethers v6, structs are returned as a Result object.
    const cert = result; 
    
    if (!cert || cert.id.toString() === '0') throw new Error('Certificate does not exist.');

    el.innerHTML = buildResult(cert);
    addToHistory({ type: 'id', query: id.toString(), found: true, revoked: cert.isRevoked, name: cert.studentName });
    showToast('Verification complete ✓', 'success', 3000);
  } catch (err) {
    console.error(err);
    const msg = err.message.includes('does not exist') || err.message.includes('revert')
      ? `Certificate #${id} does not exist on the blockchain.`
      : `Error: ${err.message}`;
    el.innerHTML = buildNotFound(id, msg);
    addToHistory({ type: 'id', query: id.toString(), found: false, revoked: false, name: '—' });
    showToast('Certificate not found', 'warning');
  } finally {
    btn.disabled = false; btn.textContent = '🔍 Verify';
  }
}

// ─── Verify by IPFS Hash ──────────────────────────
async function verifyByHash() {
  const hash = document.getElementById('v-hash').value.trim();
  if (!hash) { showToast('Please enter an IPFS hash.', 'warning'); return; }

  const el = document.getElementById('result-hash');
  el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:16px 0;color:var(--text-3)">
    <div class="loading-spinner" style="width:24px;height:24px;border-width:2px"></div> Querying blockchain...
  </div>`;

  try {
    if (!readContract) throw new Error('Contract not connected.');
    const result = await readContract.verifyByHash(hash);
    const cert = result[0];
    const found = result[1];

    if (!found || cert.id.toString() === '0') {
      el.innerHTML = buildNotFound(hash, 'No certificate matches this IPFS hash.');
      addToHistory({ type: 'hash', query: hash.slice(0,16)+'...', found: false, revoked: false, name: '—' });
      return;
    }
    el.innerHTML = buildResult(cert);
    addToHistory({ type: 'hash', query: hash.slice(0,16)+'...', found: true, revoked: cert.isRevoked, name: cert.studentName });
    showToast('Verification complete ✓', 'success', 3000);
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="alert alert-danger" style="margin-top:16px">❌ ${err.message}</div>`;
  }
}

// ─── Verify by File Upload ────────────────────────
async function verifyByFile(file) {
  if (!file) return;
  if (file.type !== 'application/pdf') { showToast('Only PDF files are allowed.', 'error'); return; }
  
  const el = document.getElementById('result-file');
  el.innerHTML = `<div style="display:flex;align-items:center;gap:10px;padding:16px 0;color:var(--text-3)">
    <div class="loading-spinner" style="width:24px;height:24px;border-width:2px"></div> Analyzing file and computing hash...
  </div>`;
  
  try {
    // We upload it to Pinata to reliably get the exact CID used by the system.
    const computedHash = await ipfsHelper.uploadFile(file, { name: "Verification_Check" });
    
    // Now verify the computed hash on the blockchain
    if (!readContract) throw new Error('Contract not connected.');
    const result = await readContract.verifyByHash(computedHash);
    const cert = result[0];
    const found = result[1];
    
    if (!found || cert.id.toString() === '0') {
      el.innerHTML = `
        <div class="verify-result verify-invalid" style="margin-top:20px">
          <div style="font-family:monospace;font-size:.8rem;margin-bottom:12px;background:var(--bg-card);padding:10px;border-radius:6px;">
            <div><strong>Generated File Hash:</strong> ${computedHash}</div>
            <div style="color:var(--red);margin-top:4px"><strong>Blockchain Match:</strong> Not Found ❌</div>
          </div>
          <div class="alert alert-danger">
            ⚠️ The generated hash of this file does not match any certificate on the blockchain. The file is either fake or has been altered.
          </div>
        </div>`;
      addToHistory({ type: 'file', query: file.name, found: false, revoked: false, name: '—' });
      return;
    }
    
    el.innerHTML = `
      <div style="font-family:monospace;font-size:.8rem;margin-top:20px;background:var(--bg-card);border:1px solid var(--green);padding:10px;border-radius:6px;color:var(--green)">
        <div><strong>Generated File Hash:</strong> ${computedHash}</div>
        <div style="margin-top:4px"><strong>Blockchain Match:</strong> Verified ✓</div>
      </div>
    ` + buildResult(cert);
    
    addToHistory({ type: 'file', query: file.name, found: true, revoked: cert.isRevoked, name: cert.studentName });
    showToast('File verified successfully! ✓', 'success', 3000);
    
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="alert alert-danger" style="margin-top:16px">❌ Failed to process file: ${err.message}</div>`;
  }
}

// ─── Result Renderers ─────────────────────────────
function buildResult(c) {
  const revoked = c.isRevoked;
  const cls     = revoked ? 'verify-revoked' : 'verify-valid';
  const icon    = revoked ? '⚠️' : '✅';
  const color   = revoked ? 'var(--amber)' : 'var(--green)';
  const label   = revoked ? 'CERTIFICATE REVOKED' : 'CERTIFICATE IS VALID';

  return `
  <div class="verify-result ${cls}" style="margin-top:20px">
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:20px">
      <div class="verify-icon" style="margin:0;font-size:2.5rem">${icon}</div>
      <div>
        <div class="verify-title" style="color:${color}">${label}</div>
        <div style="font-size:.8rem;color:var(--text-3);margin-top:4px">
          Verified on Ethereum Blockchain • ${new Date().toLocaleString()}
        </div>
      </div>
    </div>
    <div class="result-grid" style="display:grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 0 24px;">
      ${vf('Certificate ID',    '#' + c.id.toString())}
      ${vf('Student Name',      c.studentName)}
      ${vf('Degree',            c.degree)}
      ${vf('Program',           c.program)}
      ${vf('Institution',       c.institution)}
      ${vf('Graduation Year',   c.graduationYear.toString())}
      ${vf('Issue Date',        formatTimestamp(c.issuedAt))}
      ${vf('Status',            revoked ? '🚫 REVOKED' : '✅ VALID')}
    </div>
    <div class="verify-field" style="border-bottom:none">
      <span class="vf-key">Issued By (Institution Wallet)</span>
      <span class="vf-val" style="font-family:monospace;font-size:.8rem">${c.issuedBy}</span>
    </div>
    <div class="verify-field" style="border-bottom:none">
      <span class="vf-key">Student Wallet</span>
      <span class="vf-val" style="font-family:monospace;font-size:.8rem">${c.studentWallet}</span>
    </div>
    <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
      <a href="${ipfsHelper.getURL(c.ipfsHash)}" target="_blank" class="btn btn-ghost btn-sm">
        📄 View Certificate PDF
      </a>
      <button class="btn btn-ghost btn-sm" onclick="showQRModal('${c.id.toString()}')">
        📱 QR Code
      </button>
      <button class="btn btn-ghost btn-sm" onclick="copyToClipboard('${c.id.toString()}')">
        📋 Copy ID
      </button>
      <button class="btn btn-ghost btn-sm" onclick="printResult()">
        🖨️ Print
      </button>
    </div>
    ${revoked ? `<div class="alert alert-warning" style="margin-top:16px">
      ⚠️ This certificate has been officially revoked by the issuing institution. It should not be accepted.
    </div>` : ''}
  </div>`;
}

function buildNotFound(query, reason) {
  return `
  <div class="verify-result verify-invalid" style="margin-top:20px">
    <div style="display:flex;align-items:center;gap:16px;margin-bottom:12px">
      <div class="verify-icon" style="margin:0;font-size:2.5rem">❌</div>
      <div>
        <div class="verify-title" style="color:var(--red)">NOT FOUND</div>
        <div style="font-size:.8rem;color:var(--text-3);margin-top:4px">Query: ${query}</div>
      </div>
    </div>
    <p style="color:var(--text-2);font-size:.875rem">${reason}</p>
    <div class="alert alert-danger" style="margin-top:16px">
      ⚠️ No matching certificate found on the blockchain. This credential may be fraudulent or the ID may be incorrect.
    </div>
  </div>`;
}

function vf(k, v) {
  return `<div class="verify-field"><span class="vf-key">${k}</span><span class="vf-val">${v}</span></div>`;
}

function printResult() {
  window.print();
}

// ─── History ──────────────────────────────────────
function addToHistory(entry) {
  const history = store.get('verify_history') || [];
  history.unshift({ ...entry, timestamp: Date.now() });
  if (history.length > 20) history.pop();
  store.set('verify_history', history);
}

function renderHistory() {
  const el = document.getElementById('history-list');
  if (!el) return;
  const history = store.get('verify_history') || [];
  if (history.length === 0) {
    el.innerHTML = emptyState('🕓', 'No history yet', 'Verification searches will appear here.');
    return;
  }
  el.innerHTML = history.map(h => `
    <div class="history-item" onclick="quickVerify('${h.type}','${h.query}')">
      <div class="h-icon">${h.found ? (h.revoked ? '⚠️' : '✅') : '❌'}</div>
      <div class="h-text">
        <div style="font-weight:600;font-size:.85rem">${h.found ? h.name : 'Not Found'}</div>
        <div style="color:var(--text-3);font-size:.75rem">${h.type === 'id' ? 'ID #' : 'Hash: '}${h.query}</div>
      </div>
      <div class="h-time">${formatTimeAgo(h.timestamp / 1000)}</div>
    </div>
  `).join('');
}

function quickVerify(type, query) {
  showSection('verify', null);
  if (type === 'id') {
    switchTab('id');
    document.getElementById('v-cert-id').value = query;
    verifyById();
  } else {
    switchTab('hash');
    document.getElementById('v-hash').value = query;
    verifyByHash();
  }
}

function clearHistory() {
  store.del('verify_history');
  renderHistory();
  showToast('History cleared.', 'info', 2000);
}

// ─── URL Params ───────────────────────────────────
function checkURLParams() {
  const params = new URLSearchParams(window.location.search);
  const certId = params.get('certId');
  if (certId) {
    document.getElementById('v-cert-id').value = certId;
    showToast(`Auto-verifying certificate #${certId}...`, 'info', 2000);
    setTimeout(verifyById, 800);
  }
}

function showQRModal(certId) {
  const link = `${window.location.protocol}//${window.location.host}${window.location.pathname}?certId=${certId}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link)}`;
  
  showModal('Verification QR Code', `
    <div style="text-align:center;padding:10px">
      <p style="margin-bottom:16px;color:var(--text-3);font-size:.85rem">Scan this QR code to verify Certificate #${certId} instantly.</p>
      <div style="background:#fff;padding:16px;border-radius:12px;display:inline-block;box-shadow:0 10px 20px rgba(0,0,0,0.1)">
        <img src="${qrUrl}" alt="QR Code" style="display:block;width:200px;height:200px" />
      </div>
      <div style="margin-top:20px">
        <a href="${qrUrl}" download="Certificate_${certId}_QR.png" target="_blank" class="btn btn-primary btn-sm">💾 Download QR</a>
      </div>
    </div>
  `);
}

init();
