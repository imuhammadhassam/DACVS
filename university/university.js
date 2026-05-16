/** DACVS — University Dashboard Logic */

let contract, userAddress, uniInfo;
let selectedFile = null;
let uploadedHash = null;
let allIssuedCerts = [];

// ─── Init ─────────────────────────────────────────
async function init() {
  if (!dacvsWeb3.isConfigured()) {
    showNotConfigured(); return;
  }
  try {
    showLoading('Connecting wallet...');
    const result = await dacvsWeb3.connect();
    userAddress = result.address;
    if (result.role !== 'university') {
      hideLoading();
      showAccessDenied(result.role); return;
    }
    contract = dacvsWeb3.contract;
    uniInfo = await contract.universities(userAddress);
    document.getElementById('uni-name-sidebar').textContent = uniInfo.name || 'University';
    renderWalletBadge(userAddress, 'university');
    hideLoading();
    await loadOverview();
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
      <div class="logo-big">🏛️</div><h2>University Dashboard</h2>
      <p>Connect your authorized university wallet to access the issuer panel.</p>
      <button class="btn btn-primary btn-lg" onclick="location.reload()">
        <span class="metamask-icon">🦊</span> Connect MetaMask
      </button>
      <div style="margin-top:16px"><a href="../index.html" class="btn btn-ghost">← Back</a></div>
    </div></div>`;
}

function showAccessDenied(role) {
  document.querySelector('.main-content').innerHTML = `
    <div class="connect-screen"><div class="connect-card">
      <div class="logo-big">🚫</div><h2>Access Denied</h2>
      <p>This wallet is not a registered university. Your role is <strong>${role}</strong>.</p>
      <button class="btn btn-ghost btn-lg" style="margin-top:16px" onclick="window.location.href='../index.html'">← Back</button>
    </div></div>`;
}

function showSection(name, el) {
  ['overview','issue','issued'].forEach(s => {
    document.getElementById('sec-' + s).style.display = s === name ? '' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  if (el) el.classList.add('active');
  if (name === 'issued') loadIssuedCerts();
  if (name === 'overview') loadOverview();
}

// ─── Overview ─────────────────────────────────────
async function loadOverview() {
  try {
    const ids = await contract.getUniversityCertificates(userAddress);
    document.getElementById('s-total').textContent = ids.length;
    document.getElementById('s-wallet').textContent = shortAddr(userAddress);

    if (ids.length === 0) {
      document.getElementById('s-active').textContent = '0';
      document.getElementById('s-revoked').textContent = '0';
      document.getElementById('recent-certs-wrap').innerHTML =
        emptyState('📝', 'No certificates issued yet', 'Issue your first certificate to get started.');
      return;
    }

    const allIds = [...ids];
    const recent = allIds.slice(-5).reverse();
    const certs = await Promise.all(recent.map(id => contract.verifyCertificate(id)));

    let active = 0, revoked = 0;
    // Count all
    for (const id of allIds) {
      const c = await contract.verifyCertificate(id);
      c.isRevoked ? revoked++ : active++;
    }
    document.getElementById('s-active').textContent = active;
    document.getElementById('s-revoked').textContent = revoked;

    document.getElementById('recent-certs-wrap').innerHTML = renderCertsTable(certs, true);
  } catch (err) { handleContractError(err); }
}

// ─── Issued Certs List ────────────────────────────
async function loadIssuedCerts() {
  const el = document.getElementById('issued-list');
  el.innerHTML = `<div class="empty-state"><div class="loading-spinner" style="margin:0 auto"></div></div>`;
  try {
    const ids = await contract.getUniversityCertificates(userAddress);
    if (ids.length === 0) {
      el.innerHTML = emptyState('📜', 'No certificates issued yet', 'Use "Issue Certificate" to get started.');
      return;
    }
    const certs = await Promise.all(ids.map(id => contract.verifyCertificate(id)));
    allIssuedCerts = certs;
    el.innerHTML = renderCertsTable(certs, false);
  } catch (err) { handleContractError(err); }
}

function filterCerts(query) {
  const filtered = allIssuedCerts.filter(c =>
    c.studentName.toLowerCase().includes(query.toLowerCase()) ||
    c.id.toString().includes(query)
  );
  document.getElementById('issued-list').innerHTML =
    filtered.length ? renderCertsTable(filtered, false)
      : emptyState('🔍', 'No results found', 'Try a different search term.');
}

function renderCertsTable(certs, compact) {
  const rows = certs.map(c => `
    <tr>
      <td><strong>#${c.id.toString()}</strong></td>
      <td>${c.studentName}</td>
      <td>${c.degree}</td>
      <td>${c.program}</td>
      <td>${c.graduationYear.toString()}</td>
      <td>${formatTimestamp(c.issuedAt)}</td>
      <td>${statusBadge(c.isRevoked)}</td>
      ${!compact ? `<td>
        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
          <a href="${ipfsHelper.getURL(c.ipfsHash)}" target="_blank" class="btn btn-ghost btn-sm">
            📄 View Certificate PDF
          </a>
          <button class="btn btn-ghost btn-sm" onclick="showQRModal('${c.id.toString()}')">
            📱 Show QR Code
          </button>
          <button class="btn btn-ghost btn-sm" onclick="copyToClipboard('${c.id.toString()}')">
            📋 Copy ID
          </button>
          ${!c.isRevoked ? `<button class="btn btn-sm btn-danger" onclick="confirmRevoke(${c.id},'${c.studentName}')">Revoke</button>` : '<span class="badge badge-revoked">Revoked</span>'}
        </div>
      </td>` : ''}
    </tr>`).join('');

  return `<div class="table-wrap"><table>
    <thead><tr>
      <th>ID</th><th>Student</th><th>Degree</th><th>Program</th><th>Year</th><th>Issued</th><th>Status</th>
      ${!compact ? '<th>Actions</th>' : ''}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

// ─── Multi-Step Issue Form ─────────────────────────
function goToStep2() {
  const wallet  = document.getElementById('f-wallet').value.trim();
  const name    = document.getElementById('f-name').value.trim();
  const degree  = document.getElementById('f-degree').value;
  const program = document.getElementById('f-program').value.trim();
  const year    = document.getElementById('f-year').value;
  if (!wallet || !name || !degree || !program || !year) {
    showToast('Please fill in all required fields.', 'warning'); return;
  }
  if (!ethers.isAddress(wallet)) {
    showToast('Invalid student wallet address.', 'error'); return;
  }
  setStep(2);
  document.getElementById('issue-step-1').style.display = 'none';
  document.getElementById('issue-step-2').style.display = '';
}

function backToStep1() {
  setStep(1);
  document.getElementById('issue-step-2').style.display = 'none';
  document.getElementById('issue-step-1').style.display = '';
}

function backToStep2() {
  setStep(2);
  document.getElementById('issue-step-3').style.display = 'none';
  document.getElementById('issue-step-2').style.display = '';
}

function setStep(n) {
  for (let i = 1; i <= 4; i++) {
    const el = document.getElementById('step' + i);
    el.classList.remove('active','done');
    if (i < n) el.classList.add('done');
    else if (i === n) el.classList.add('active');
    if (i < n) el.querySelector('.step-dot').textContent = '✓';
    else el.querySelector('.step-dot').textContent = i;
  }
}

// ─── File Handling ────────────────────────────────
function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.add('dragover');
}
function handleDragLeave() {
  document.getElementById('drop-zone').classList.remove('dragover');
}
function handleDrop(e) {
  e.preventDefault();
  document.getElementById('drop-zone').classList.remove('dragover');
  const f = e.dataTransfer.files[0];
  if (f) handleFileSelect(f);
}
function handleFileSelect(f) {
  if (!f) return;
  if (f.type !== 'application/pdf') { showToast('Only PDF files are allowed.', 'error'); return; }
  if (f.size > 10 * 1024 * 1024) { showToast('File must be under 10MB.', 'error'); return; }
  selectedFile = f;
  uploadedHash = null;
  document.getElementById('file-info').style.display = 'flex';
  document.getElementById('file-name').textContent = f.name;
  document.getElementById('file-size').textContent = (f.size / 1024).toFixed(1) + ' KB';
  document.getElementById('ipfs-status').style.display = 'none';
}
function clearFile() {
  selectedFile = null; uploadedHash = null;
  document.getElementById('file-info').style.display = 'none';
  document.getElementById('ipfs-status').style.display = 'none';
  document.getElementById('cert-file').value = '';
}

async function uploadToIPFS() {
  if (!selectedFile) { showToast('Please select a PDF file first.', 'warning'); return; }
  const btn = document.getElementById('upload-btn');
  btn.disabled = true; btn.textContent = '⏳ Uploading...';
  showLoading('Uploading to IPFS via Pinata...');
  try {
    const name = document.getElementById('f-name').value.trim();
    const institution = uniInfo.name || 'University';
    uploadedHash = await ipfsHelper.uploadFile(selectedFile, { name, studentName: name, institution });
    hideLoading();
    document.getElementById('ipfs-status').style.display = 'flex';
    document.getElementById('ipfs-hash-display').textContent = uploadedHash;
    showToast('Uploaded to IPFS! ✓', 'success');
    // Auto-advance to step 3
    setTimeout(() => goToStep3(), 800);
  } catch (err) {
    hideLoading();
    showToast('IPFS upload failed: ' + err.message, 'error', 6000);
  } finally {
    btn.disabled = false; btn.textContent = '📤 Upload to IPFS';
  }
}

function goToStep3() {
  if (!uploadedHash) { showToast('Upload to IPFS first.', 'warning'); return; }
  setStep(3);
  document.getElementById('issue-step-2').style.display = 'none';
  document.getElementById('issue-step-3').style.display = '';

  const name    = document.getElementById('f-name').value.trim();
  const wallet  = document.getElementById('f-wallet').value.trim();
  const degree  = document.getElementById('f-degree').value;
  const program = document.getElementById('f-program').value.trim();
  const year    = document.getElementById('f-year').value;

  document.getElementById('confirm-preview').innerHTML = `
    <div class="cert-card">
      <div class="cert-id">Certificate Preview</div>
      <div class="cert-name">${name}</div>
      <div class="cert-deg">${degree} — ${program}</div>
      <div class="cert-meta">
        <div class="cert-meta-item"><span class="k">Student Wallet</span><span class="v">${shortAddr(wallet)}</span></div>
        <div class="cert-meta-item"><span class="k">Institution</span><span class="v">${uniInfo.name || '—'}</span></div>
        <div class="cert-meta-item"><span class="k">Graduation Year</span><span class="v">${year}</span></div>
        <div class="cert-meta-item"><span class="k">IPFS Hash</span><span class="v" style="font-size:.72rem">${uploadedHash.slice(0,20)}...</span></div>
      </div>
    </div>`;
}

async function issueCertificate() {
  const wallet  = document.getElementById('f-wallet').value.trim();
  const name    = document.getElementById('f-name').value.trim();
  const degree  = document.getElementById('f-degree').value;
  const program = document.getElementById('f-program').value.trim();
  const year    = parseInt(document.getElementById('f-year').value);
  const btn = document.getElementById('issue-btn');
  btn.disabled = true; btn.textContent = '⏳ Issuing...';
  showLoading('Submitting to blockchain...');
  try {
    const tx = await contract.issueCertificate(wallet, name, degree, program, uploadedHash, year);
    showLoading('Waiting for confirmation...');
    const receipt = await tx.wait();
    hideLoading();
    setStep(4);
    document.getElementById('issue-step-3').style.display = 'none';
    document.getElementById('issue-step-4').style.display = '';
    // Parse event to get cert ID
    const event = receipt.logs.find(l => {
      try { const d = contract.interface.parseLog(l); return d && d.name === 'CertificateIssued'; } catch { return false; }
    });
    let certId = '—';
    if (event) { const parsed = contract.interface.parseLog(event); certId = parsed.args[0].toString(); }
    document.getElementById('success-cert-id').textContent = `Certificate ID: #${certId}  |  TX: ${receipt.hash.slice(0,18)}...`;
    
    // Add QR Code to success screen
    const link = `${window.location.protocol}//${window.location.host}${window.location.pathname.replace('university/dashboard.html','employer/dashboard.html')}?certId=${certId}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(link)}`;
    document.getElementById('issue-step-4').insertAdjacentHTML('beforeend', `
      <div style="margin-top:24px; text-align:center;">
        <div style="background:#fff; padding:12px; border-radius:10px; display:inline-block; margin-bottom:10px;">
          <img src="${qrUrl}" alt="QR Code" style="width:150px; height:150px; display:block;" />
        </div>
        <p style="font-size:0.8rem; color:var(--text-3);">Scan to verify instantly</p>
      </div>
    `);

    showToast('Certificate issued on blockchain! 🎉', 'success', 6000);
  } catch (err) {
    hideLoading();
    handleContractError(err);
  } finally {
    btn.disabled = false; btn.textContent = '✅ Issue Certificate';
  }
}

function resetForm() {
  ['f-wallet','f-name','f-year','f-program'].forEach(id => document.getElementById(id).value = '');
  document.getElementById('f-degree').value = '';
  clearFile();
  uploadedHash = null;
  setStep(1);
  ['issue-step-2','issue-step-3','issue-step-4'].forEach(id => document.getElementById(id).style.display = 'none');
  document.getElementById('issue-step-1').style.display = '';
}

// ─── Revoke ───────────────────────────────────────
function confirmRevoke(id, name) {
  showModal('Revoke Certificate',
    `<div class="alert alert-danger">⚠️ This will mark <strong>${name}'s</strong> certificate #${id} as REVOKED on the blockchain. This cannot be undone.</div>`,
    () => revokeIt(id));
}

async function revokeIt(id) {
  showLoading('Revoking certificate...');
  try {
    const tx = await contract.revokeCertificate(id);
    await tx.wait();
    hideLoading();
    showToast('Certificate revoked on-chain.', 'success');
    await loadIssuedCerts();
  } catch (err) { hideLoading(); handleContractError(err); }
}

function showQRModal(certId) {
  const link = `${window.location.protocol}//${window.location.host}${window.location.pathname.replace('university/dashboard.html','employer/dashboard.html')}?certId=${certId}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link)}`;
  
  showModal('Verification QR Code', `
    <div style="text-align:center;padding:10px">
      <p style="margin-bottom:16px;color:var(--text-3);font-size:.85rem">Scan to verify Certificate #${certId} instantly.</p>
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
