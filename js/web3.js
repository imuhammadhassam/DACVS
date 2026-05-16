/**
 * DACVS — Web3 / MetaMask Connection Layer
 * Uses ethers.js v6 (loaded via CDN)
 */

class DACVSWeb3 {
  constructor() {
    this.provider = null;
    this.signer = null;
    this.contract = null;
    this.userAddress = null;
    this.userRole = null; // 'admin' | 'university' | 'student'
    this.networkName = "Disconnected";
  }

  /** Connect MetaMask wallet */
  async connect() {
    if (!window.ethereum) {
      throw new Error("MetaMask not installed. Please install MetaMask to use DACVS.");
    }

    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    this.provider = new ethers.BrowserProvider(window.ethereum);
    this.signer = await this.provider.getSigner();
    this.userAddress = accounts[0];

    // Check network
    const network = await this.provider.getNetwork();
    this.chainId = Number(network.chainId);
    this.networkName = this._getNetworkName(this.chainId);

    if (this.chainId !== DACVS_CONFIG.CHAIN_ID) {
      showToast(`Warning: Connected to ${this.networkName}, but contract is on ${DACVS_CONFIG.NETWORK_NAME}.`, 'warning', 7000);
    }

    // Load contract
    this.contract = new ethers.Contract(
      DACVS_CONFIG.CONTRACT_ADDRESS,
      DACVS_CONFIG.ABI,
      this.signer
    );

    // Determine role
    this.userRole = await this.detectRole(this.userAddress);

    // Listen for account changes
    window.ethereum.on("accountsChanged", (accs) => {
      if (accs.length === 0) {
        window.location.reload();
      } else {
        window.location.reload();
      }
    });

    window.ethereum.on("chainChanged", () => window.location.reload());

    return { address: this.userAddress, role: this.userRole };
  }

  /** Detect role of connected wallet */
  async detectRole(address) {
    if (!this.contract) return "student";
    try {
      const [isAdminResult, isUniResult] = await Promise.all([
        this.contract.isAdmin(address),
        this.contract.isUniversity(address),
      ]);
      if (isAdminResult) return "admin";
      if (isUniResult) return "university";
      return "student";
    } catch (e) {
      console.error("Role detection failed:", e);
      return "student";
    }
  }

  /** Get friendly network name */
  _getNetworkName(chainId) {
    const maps = { 1: "Ethereum Mainnet", 11155111: "Sepolia Testnet", 5: "Goerli", 137: "Polygon", 80001: "Mumbai" };
    return maps[chainId] || `Chain ID ${chainId}`;
  }

  /** Get read-only contract (no signer needed for public views) */
  async getReadContract() {
    if (this.contract) return this.contract;
    
    let provider;
    if (window.ethereum) {
      provider = new ethers.BrowserProvider(window.ethereum);
    } else {
      // Use a more reliable public RPC for Sepolia that supports CORS better
      const rpc = DACVS_CONFIG.RPC_URL || "https://rpc.ankr.com/eth_sepolia";
      provider = new ethers.JsonRpcProvider(rpc);
    }
    
    return new ethers.Contract(DACVS_CONFIG.CONTRACT_ADDRESS, DACVS_CONFIG.ABI, provider);
  }

  /** Get formatted address */
  shortAddress(addr) {
    if (!addr) return "";
    return addr.slice(0, 6) + "..." + addr.slice(-4);
  }

  /** Format unix timestamp */
  formatDate(timestamp) {
    if (!timestamp) return "N/A";
    const ts = Number(timestamp);
    if (ts === 0) return "N/A";
    return new Date(ts * 1000).toLocaleDateString("en-US", {
      year: "numeric", month: "long", day: "numeric"
    });
  }

  /** Check if contract address is set */
  isConfigured() {
    return DACVS_CONFIG.CONTRACT_ADDRESS !== "0x0000000000000000000000000000000000000000";
  }
}

// Singleton instance
const dacvsWeb3 = new DACVSWeb3();
