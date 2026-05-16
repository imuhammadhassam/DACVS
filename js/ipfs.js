/**
 * DACVS — IPFS / Pinata Integration
 * Handles file upload and retrieval via Pinata API
 */

class IPFSHelper {
  constructor() {
    this.apiKey = DACVS_CONFIG.PINATA_API_KEY;
    this.secretKey = DACVS_CONFIG.PINATA_SECRET_KEY;
    this.gateway = DACVS_CONFIG.PINATA_GATEWAY;
    this.pinataEndpoint = "https://api.pinata.cloud/pinning/pinFileToIPFS";
    this.pinataJSONEndpoint = "https://api.pinata.cloud/pinning/pinJSONToIPFS";
  }

  /**
   * Upload a file to IPFS via Pinata
   * @param {File} file - The file object to upload
   * @param {Object} metadata - Metadata to attach to the pin
   * @returns {Promise<string>} IPFS CID
   */
  async uploadFile(file, metadata = {}) {
    if (this.apiKey === "YOUR_PINATA_API_KEY") {
      // Demo mode: return a fake hash for testing without Pinata
      console.warn("Pinata not configured. Using demo mode.");
      return this._generateDemoHash(file.name);
    }

    const formData = new FormData();
    formData.append("file", file);

    const pinataMetadata = JSON.stringify({
      name: metadata.name || file.name,
      keyvalues: {
        studentName: metadata.studentName || "",
        institution: metadata.institution || "",
        degree: metadata.degree || "",
        uploadedAt: new Date().toISOString(),
      },
    });
    formData.append("pinataMetadata", pinataMetadata);

    const pinataOptions = JSON.stringify({ cidVersion: 1 });
    formData.append("pinataOptions", pinataOptions);

    const response = await fetch(this.pinataEndpoint, {
      method: "POST",
      headers: {
        pinata_api_key: this.apiKey,
        pinata_secret_api_key: this.secretKey,
      },
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(`Pinata upload failed: ${err.error?.details || response.statusText}`);
    }

    const data = await response.json();
    console.log(`%c[IPFS] Successfully pinned file: ${data.IpfsHash}`, "color: #10b981; font-weight: bold;");
    return data.IpfsHash;
  }

  /**
   * Upload JSON metadata to IPFS
   */
  async uploadJSON(jsonData, name = "certificate-metadata") {
    if (this.apiKey === "YOUR_PINATA_API_KEY") {
      return this._generateDemoHash(name);
    }

    const response = await fetch(this.pinataJSONEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        pinata_api_key: this.apiKey,
        pinata_secret_api_key: this.secretKey,
      },
      body: JSON.stringify({
        pinataContent: jsonData,
        pinataMetadata: { name },
      }),
    });

    if (!response.ok) throw new Error("Pinata JSON upload failed");
    const data = await response.json();
    return data.IpfsHash;
  }

  /**
   * Get the IPFS gateway URL for a CID
   */
  getURL(cid) {
    if (!cid) return "#";
    return `${this.gateway}${cid}`;
  }

  /**
   * Generate a demo hash for testing (when Pinata not configured)
   */
  _generateDemoHash(seed) {
    const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    let hash = "Qm";
    const combined = seed + Date.now();
    for (let i = 0; i < 44; i++) {
      hash += chars[Math.abs(this._simpleHash(combined + i)) % chars.length];
    }
    return hash;
  }

  _simpleHash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return h;
  }

  /** Test Pinata connection */
  async testConnection() {
    if (this.apiKey === "YOUR_PINATA_API_KEY") return false;
    try {
      const resp = await fetch("https://api.pinata.cloud/data/testAuthentication", {
        headers: {
          pinata_api_key: this.apiKey,
          pinata_secret_api_key: this.secretKey,
        },
      });
      return resp.ok;
    } catch {
      return false;
    }
  }
}

const ipfsHelper = new IPFSHelper();
