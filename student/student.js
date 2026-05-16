/** DACVS — Student Dashboard Logic */

let contract, userAddress;

async function init() {
  if (!dacvsWeb3.isConfigured()) {
    showNotConfigured(); return;
  }
  try {
    showLoading('Connecting wallet...');
    const result = await dacvsWeb3.connect();
    userAddress = result.address;
    contract = dacvsWeb3.contract;
    renderWalletBadge(userAddress, 'student');
    document.getElementById('s-wallet').textContent = shortAddr(userAddress);
    hideLoading();
    await loadCerts();
  } catch (err) {
    hideLoading();
    showConnectScreen();
  }
}

function showNotConfigured() {
  document.querySelector('.main-content').innerHTML = `
    <div class="connect-screen"><div class="connect-card">
      <div class="logo-big">⚙️</div><h2>Contract Not Configured</h2>
      <p>Update <strong>js/config.js</strong> with your deployed contract address.</p>
      <a href="../index.html" class="btn btn-ghost btn-lg" style="margin-top:16px">← Back</a>
    </div></div>`;
}

function showConnectScreen() {
  document.querySelector('.main-content').innerHTML = `
    <div class="connect-screen"><div class="connect-card">
      <div class="logo-big">🎓</div><h2>Student Portal</h2>
      <p>Connect your MetaMask wallet to view your blockchain-verified certificates.</p>
      <button class="btn btn-primary btn-lg" onclick="location.reload()">
        <span class="metamask-icon">🦊</span> Connect MetaMask
      </button>
      <div style="margin-top:16px"><a href="../index.html" class="btn btn-ghost">← Back</a></div>
    </div></div>`;
}

function showSection(name, el) {
  ['certs','verify'].forEach(s => {
    document.getElementById('sec-' + s).style.display = s === name ? '' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
}

async function loadCerts() {
  const wrap = document.getElementById('cert-grid-wrap');
  wrap.innerHTML = `<div class="empty-state"><div class="loading-spinner" style="margin:0 auto"></div></div>`;
  try {
    const ids = await contract.getStudentCertificates(userAddress);
    document.getElementById('s-total').textContent = ids.length;

    if (ids.length === 0) {
      document.getElementById('s-valid').textContent = '0';
      document.getElementById('s-revoked').textContent = '0';
      wrap.innerHTML = emptyState('🎓', 'No certificates found',
        'Your university must issue certificates to your wallet address.');
      return;
    }

    const certs = await Promise.all(ids.map(id => contract.verifyCertificate(id)));
    const valid   = certs.filter(c => !c.isRevoked).length;
    const revoked = certs.filter(c => c.isRevoked).length;
    document.getElementById('s-valid').textContent   = valid;
    document.getElementById('s-revoked').textContent = revoked;

    wrap.innerHTML = `<div class="cert-grid">${certs.map(renderCertCard).join('')}</div>`;
  } catch (err) { handleContractError(err); }
}

function renderCertCard(c) {
  const isRevoked = c.isRevoked;
  const ipfsUrl   = ipfsHelper.getURL(c.ipfsHash);
  const shareLink = `${window.location.origin}${window.location.pathname.replace('student/dashboard.html','employer/dashboard.html')}?certId=${c.id}`;

  return `
  <div class="cert-card ${isRevoked ? 'revoked' : ''}">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
      <span class="cert-id">Certificate #${c.id.toString()}</span>
      ${statusBadge(isRevoked)}
    </div>
    <div class="cert-name">${c.studentName}</div>
    <div class="cert-deg">${c.degree}</div>
    <div class="cert-meta">
      <div class="cert-meta-item"><span class="k">Program</span><span class="v">${c.program}</span></div>
      <div class="cert-meta-item"><span class="k">Institution</span><span class="v">${c.institution}</span></div>
      <div class="cert-meta-item"><span class="k">Year</span><span class="v">${c.graduationYear.toString()}</span></div>
      <div class="cert-meta-item"><span class="k">Issued</span><span class="v">${formatTimestamp(c.issuedAt)}</span></div>
      <div class="cert-meta-item"><span class="k">IPFS Hash</span><span class="v" style="font-family:monospace;font-size:.7rem;max-width:140px;overflow:hidden;text-overflow:ellipsis" title="${c.ipfsHash}">${c.ipfsHash}</span></div>
    </div>
    <div class="cert-actions">
      <a href="${ipfsUrl}" target="_blank" class="btn btn-sm btn-ghost">📄 View PDF</a>
      <button class="btn btn-sm btn-ghost" onclick="copyToClipboard('${c.ipfsHash}')">📋 Copy Hash</button>
      <button class="btn btn-sm btn-ghost" onclick="shareCard(${c.id})" title="Share Link">🔗 Share</button>
      <button class="btn btn-sm btn-ghost" onclick="showQRCode(${c.id})" title="Show QR Code">📱 QR</button>
      <button class="btn btn-sm btn-ghost" onclick="copyToClipboard('${c.id.toString()}')">📋 Copy ID</button>
    </div>
  </div>`;
}

function shareCard(certId) {
  const link = `${window.location.protocol}//${window.location.host}${window.location.pathname.replace('student/dashboard.html','employer/dashboard.html')}?certId=${certId}`;
  showModal('Share Verification Link',
    `<p style="margin-bottom:12px;color:var(--text-3)">Share this link with employers to let them verify your certificate instantly:</p>
     <div class="share-link">${link}</div>
     <div style="display:flex;gap:10px;margin-top:16px">
       <button class="btn btn-primary btn-sm" onclick="copyToClipboard('${link}')">📋 Copy Link</button>
       <button class="btn btn-ghost btn-sm" onclick="showQRCode(${certId})">📱 Show QR Code</button>
     </div>`);
}

function showQRCode(certId) {
  const link = `${window.location.protocol}//${window.location.host}${window.location.pathname.replace('student/dashboard.html','employer/dashboard.html')}?certId=${certId}`;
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

async function verifyById() {
  const id = parseInt(document.getElementById('v-id').value);
  if (!id || id < 1) { showToast('Enter a valid certificate ID.', 'warning'); return; }
  const el = document.getElementById('v-result');
  el.innerHTML = `<div class="empty-state"><div class="loading-spinner" style="margin:0 auto"></div></div>`;
  try {
    const c = await contract.verifyCertificate(id);
    if (!c || c.id.toString() === '0') throw new Error('Not found');
    el.innerHTML = renderVerifyResult(c);
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="alert alert-danger">❌ Certificate #${id} not found on blockchain or contract error.</div>`;
  }
}

function renderVerifyResult(c) {
  const cls = c.isRevoked ? 'verify-revoked' : 'verify-valid';
  const icon = c.isRevoked ? '⚠️' : '✅';
  const label = c.isRevoked ? 'REVOKED' : 'VALID CERTIFICATE';
  const color = c.isRevoked ? 'var(--amber)' : 'var(--green)';
  return `
  <div class="verify-result ${cls}" style="margin-top:16px">
    <div class="verify-icon">${icon}</div>
    <div class="verify-title" style="color:${color}">${label}</div>
    <div style="margin-top:16px">
      ${vf('Student', c.studentName)}
      ${vf('Degree', c.degree + ' — ' + c.program)}
      ${vf('Institution', c.institution)}
      ${vf('Year', c.graduationYear.toString())}
      ${vf('Issued', formatTimestamp(c.issuedAt))}
      ${vf('Document', `<a href="${ipfsHelper.getURL(c.ipfsHash)}" target="_blank" style="color:var(--accent-s)">View on IPFS ↗</a>`)}
    </div>
  </div>`;
}

function vf(k, v) {
  return `<div class="verify-field"><span class="vf-key">${k}</span><span class="vf-val">${v}</span></div>`;
}

// Auto-load certId from URL params if present
function checkURLParams() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('certId');
  if (id) {
    showSection('verify', null);
    document.getElementById('v-id').value = id;
    verifyById();
  }
}

init().then(checkURLParams);
