/** DACVS — Admin Dashboard Logic */

let contract, userAddress;

async function init() {
  if (!dacvsWeb3.isConfigured()) {
    document.querySelector('.main-content').innerHTML = `
      <div class="connect-screen">
        <div class="connect-card">
          <div class="logo-big">⚙️</div>
          <h2>Contract Not Configured</h2>
          <p>Please deploy DACVS.sol on Remix IDE and update <strong>js/config.js</strong> with your contract address and ABI.</p>
          <a href="../index.html" class="btn btn-ghost btn-lg" style="margin-top:16px">← Back to Home</a>
        </div>
      </div>`;
    return;
  }

  try {
    showLoading('Connecting wallet...');
    const result = await dacvsWeb3.connect();
    userAddress = result.address;

    if (result.role !== 'admin') {
      hideLoading();
      document.querySelector('.main-content').innerHTML = `
        <div class="connect-screen">
          <div class="connect-card">
            <div class="logo-big">🚫</div>
            <h2>Access Denied</h2>
            <p>Your wallet <strong>${shortAddr(userAddress)}</strong> is not the admin address for this contract.</p>
            <button class="btn btn-ghost btn-lg" style="margin-top:16px" onclick="window.location.href='../index.html'">← Back</button>
          </div>
        </div>`;
      return;
    }

    contract = dacvsWeb3.contract;
    renderWalletBadge(userAddress, 'admin');
    hideLoading();
    await loadAll();
  } catch (err) {
    hideLoading();
    if (err.message.includes('MetaMask')) {
      showConnectScreen();
    } else {
      showToast(err.message, 'error', 6000);
    }
  }
}

function showConnectScreen() {
  document.querySelector('.main-content').innerHTML = `
    <div class="connect-screen">
      <div class="connect-card">
        <div class="logo-big">👑</div>
        <h2>Admin Dashboard</h2>
        <p>Connect your MetaMask wallet to access the admin panel. Only the contract deployer has admin access.</p>
        <button class="btn btn-primary btn-lg" onclick="location.reload()">
          <span class="metamask-icon">🦊</span> Connect MetaMask
        </button>
        <div style="margin-top:16px">
          <a href="../index.html" class="btn btn-ghost">← Back to Home</a>
        </div>
      </div>
    </div>`;
}

function showSection(name) {
  ['overview','universities','register','certificates'].forEach(s => {
    document.getElementById('sec-' + s).style.display = s === name ? '' : 'none';
  });
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  event && event.currentTarget && event.currentTarget.classList.add('active');
}

async function loadAll() {
  await Promise.all([loadStats(), loadUniversities()]);
}

async function loadStats() {
  try {
    const [total, activeUnis, adminAddr] = await contract.getStats();
    document.getElementById('s-certs').textContent = total.toString();
    document.getElementById('s-unis').textContent = activeUnis.toString();
    document.getElementById('s-net').textContent = DACVS_CONFIG.NETWORK_NAME;
    document.getElementById('s-chain').textContent = DACVS_CONFIG.CHAIN_ID;
    document.getElementById('s-addr').textContent = shortAddr(DACVS_CONFIG.CONTRACT_ADDRESS);
    document.getElementById('s-addr-full').value = DACVS_CONFIG.CONTRACT_ADDRESS;
  } catch (err) { handleContractError(err); }
}

async function loadUniversities() {
  try {
    const addresses = await contract.getAllUniversities();
    if (addresses.length === 0) {
      const empty = emptyState('🏛️', 'No Universities Registered', 'Register the first university to get started.');
      document.getElementById('uni-list-overview').innerHTML = empty;
      document.getElementById('unis-table-wrap').innerHTML = empty;
      return;
    }

    const unis = await Promise.all(addresses.map(async addr => {
      const u = await contract.universities(addr);
      return { addr, name: u.name, acronym: u.acronym, isActive: u.isActive, totalIssued: u.totalIssued, registeredAt: u.registeredAt };
    }));

    // Overview card
    document.getElementById('uni-list-overview').innerHTML = renderUniTable(unis, true);
    // Full table
    document.getElementById('unis-table-wrap').innerHTML = renderUniTable(unis, false);
  } catch (err) { handleContractError(err); }
}

function renderUniTable(unis, compact) {
  const rows = unis.map(u => `
    <tr>
      <td>${u.name}</td>
      <td><span class="badge badge-info">${u.acronym}</span></td>
      <td><code class="td-mono" title="${u.addr}">${shortAddr(u.addr)}</code></td>
      <td>${u.totalIssued.toString()}</td>
      <td>${formatTimestamp(u.registeredAt)}</td>
      <td>${u.isActive ? '<span class="badge badge-valid">Active</span>' : '<span class="badge badge-revoked">Revoked</span>'}</td>
      ${!compact ? `<td class="actions-cell">
        <button class="btn btn-sm btn-ghost" onclick="copyToClipboard('${u.addr}')" title="Copy address">📋</button>
        ${u.isActive ? `<button class="btn btn-sm btn-danger" onclick="confirmRevokeUni('${u.addr}','${u.name}')">Revoke</button>` : ''}
      </td>` : ''}
    </tr>`).join('');

  return `<div class="table-wrap"><table>
    <thead><tr>
      <th>Name</th><th>Acronym</th><th>Wallet</th><th>Certs Issued</th><th>Registered</th><th>Status</th>
      ${!compact ? '<th>Actions</th>' : ''}
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

async function registerUniversity() {
  const wallet  = document.getElementById('uni-wallet').value.trim();
  const name    = document.getElementById('uni-name').value.trim();
  const acronym = document.getElementById('uni-acronym').value.trim() || 'UNI';

  if (!wallet || !name) { showToast('Wallet address and name are required.', 'warning'); return; }
  if (!ethers.isAddress(wallet)) { showToast('Invalid Ethereum address.', 'error'); return; }

  const btn = document.getElementById('reg-btn');
  btn.disabled = true; btn.textContent = 'Registering...';
  showLoading('Submitting transaction...');

  try {
    const tx = await contract.registerUniversity(wallet, name, acronym);
    showLoading('Waiting for confirmation...');
    await tx.wait();
    hideLoading();
    showToast(`${name} registered successfully! 🎉`, 'success', 5000);
    document.getElementById('uni-wallet').value = '';
    document.getElementById('uni-name').value = '';
    document.getElementById('uni-acronym').value = '';
    await loadAll();
    showSection('universities');
  } catch (err) {
    hideLoading();
    handleContractError(err);
  } finally {
    btn.disabled = false; btn.textContent = '🏛️ Register University';
  }
}

function confirmRevokeUni(addr, name) {
  showModal('Revoke University', `
    <div class="alert alert-danger">⚠️ This will prevent <strong>${name}</strong> from issuing new certificates. Existing certificates remain valid on-chain.</div>
    <p>Wallet: <code>${shortAddr(addr)}</code></p>
  `, () => revokeUniversity(addr, name));
}

async function revokeUniversity(addr, name) {
  showLoading('Revoking university...');
  try {
    const tx = await contract.revokeUniversity(addr);
    await tx.wait();
    hideLoading();
    showToast(`${name} has been revoked.`, 'success');
    await loadAll();
  } catch (err) {
    hideLoading();
    handleContractError(err);
  }
}

async function lookupCert() {
  const id = parseInt(document.getElementById('cert-search').value);
  if (!id || id < 1) { showToast('Enter a valid certificate ID.', 'warning'); return; }

  const el = document.getElementById('cert-result');
  el.innerHTML = `<div class="empty-state"><div class="loading-spinner" style="margin:0 auto"></div></div>`;

  try {
    const c = await contract.verifyCertificate(id);
    if (!c || c.id.toString() === '0') throw new Error('Not found');
    el.innerHTML = renderCertDetail(c);
  } catch (err) {
    console.error(err);
    el.innerHTML = emptyState('❌', `Certificate #${id} not found`, 'The ID may not exist on-chain or the contract reverted.');
  }
}

function renderCertDetail(c) {
  const revoked = c.isRevoked;
  return `
  <div class="verify-result ${revoked ? 'verify-revoked' : 'verify-valid'}">
    <div class="verify-icon">${revoked ? '⚠️' : '✅'}</div>
    <div class="verify-title" style="color:${revoked ? 'var(--amber)' : 'var(--green)'}">${revoked ? 'REVOKED' : 'VALID CERTIFICATE'}</div>
    <div style="margin-top:16px">
      ${vf('Certificate ID', '#' + c.id.toString())}
      ${vf('Student Name', c.studentName)}
      ${vf('Degree', c.degree)}
      ${vf('Program', c.program)}
      ${vf('Institution', c.institution)}
      ${vf('Student Wallet', shortAddr(c.studentWallet))}
      ${vf('Issued By', shortAddr(c.issuedBy))}
      ${vf('Issue Date', formatTimestamp(c.issuedAt))}
      ${vf('Graduation Year', c.graduationYear.toString())}
      ${vf('IPFS Hash', `<a href="${ipfsHelper.getURL(c.ipfsHash)}" target="_blank" style="color:var(--accent-s)">View PDF ↗</a>`)}
    </div>
  </div>`;
}

function vf(k, v) {
  return `<div class="verify-field"><span class="vf-key">${k}</span><span class="vf-val">${v}</span></div>`;
}

function disconnectWallet() {
  window.location.href = '../index.html';
}

init();
