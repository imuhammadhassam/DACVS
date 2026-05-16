/**
 * DACVS — Contract Configuration
 * Fill in CONTRACT_ADDRESS and ABI after deploying DACVS.sol via Remix IDE
 */

const DACVS_CONFIG = {
  // ← Paste your deployed contract address here after Remix deployment
  CONTRACT_ADDRESS: "0x7e952238872960a0b6BB54412b212A708B91Fa79",

  // Pinata IPFS Configuration (get free API keys at https://pinata.cloud)
  PINATA_API_KEY: "12d8e660b6a16d955ad0",
  PINATA_SECRET_KEY: "04ddb9ed0a3b2f7a8746f4c12f5396097eb9d02e08b499329ccff99b6d10da93",
  PINATA_GATEWAY: "https://gateway.pinata.cloud/ipfs/",

  // Ethereum Network (Sepolia Testnet recommended)
  CHAIN_ID: 11155111, // Sepolia
  NETWORK_NAME: "Sepolia Testnet",
  RPC_URL: "https://ethereum-sepolia.publicnode.com",

  // ← Paste the ABI from Remix after compiling DACVS.sol
  ABI: [
    {
      "inputs": [],
      "stateMutability": "nonpayable",
      "type": "constructor"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "certId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "studentWallet",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "issuedBy",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "ipfsHash",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "CertificateIssued",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "certId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "revokedBy",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "CertificateRevoked",
      "type": "event"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "studentWallet",
          "type": "address"
        },
        {
          "internalType": "string",
          "name": "studentName",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "degree",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "program",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "ipfsHash",
          "type": "string"
        },
        {
          "internalType": "uint256",
          "name": "graduationYear",
          "type": "uint256"
        }
      ],
      "name": "issueCertificate",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "uniWallet",
          "type": "address"
        },
        {
          "internalType": "string",
          "name": "name",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "acronym",
          "type": "string"
        }
      ],
      "name": "registerUniversity",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "certId",
          "type": "uint256"
        }
      ],
      "name": "revokeCertificate",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "uniWallet",
          "type": "address"
        }
      ],
      "name": "revokeUniversity",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "uniWallet",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "string",
          "name": "name",
          "type": "string"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "UniversityRegistered",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "uniWallet",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "UniversityRevoked",
      "type": "event"
    },
    {
      "inputs": [],
      "name": "admin",
      "outputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "name": "certificates",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "internalType": "string",
          "name": "studentName",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "degree",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "program",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "institution",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "ipfsHash",
          "type": "string"
        },
        {
          "internalType": "address",
          "name": "issuedBy",
          "type": "address"
        },
        {
          "internalType": "address",
          "name": "studentWallet",
          "type": "address"
        },
        {
          "internalType": "uint256",
          "name": "issuedAt",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "graduationYear",
          "type": "uint256"
        },
        {
          "internalType": "bool",
          "name": "isRevoked",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getAllUniversities",
      "outputs": [
        {
          "internalType": "address[]",
          "name": "",
          "type": "address[]"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getStats",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "totalCerts",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "activeUniversities",
          "type": "uint256"
        },
        {
          "internalType": "address",
          "name": "adminAddress",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "studentWallet",
          "type": "address"
        }
      ],
      "name": "getStudentCertificates",
      "outputs": [
        {
          "internalType": "uint256[]",
          "name": "",
          "type": "uint256[]"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "uniWallet",
          "type": "address"
        }
      ],
      "name": "getUniversityCertificates",
      "outputs": [
        {
          "internalType": "uint256[]",
          "name": "",
          "type": "uint256[]"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "addr",
          "type": "address"
        }
      ],
      "name": "isAdmin",
      "outputs": [
        {
          "internalType": "bool",
          "name": "",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "addr",
          "type": "address"
        }
      ],
      "name": "isUniversity",
      "outputs": [
        {
          "internalType": "bool",
          "name": "",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "name": "universities",
      "outputs": [
        {
          "internalType": "string",
          "name": "name",
          "type": "string"
        },
        {
          "internalType": "string",
          "name": "acronym",
          "type": "string"
        },
        {
          "internalType": "bool",
          "name": "isActive",
          "type": "bool"
        },
        {
          "internalType": "uint256",
          "name": "registeredAt",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "totalIssued",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "string",
          "name": "ipfsHash",
          "type": "string"
        }
      ],
      "name": "verifyByHash",
      "outputs": [
        {
          "components": [
            {
              "internalType": "uint256",
              "name": "id",
              "type": "uint256"
            },
            {
              "internalType": "string",
              "name": "studentName",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "degree",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "program",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "institution",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "ipfsHash",
              "type": "string"
            },
            {
              "internalType": "address",
              "name": "issuedBy",
              "type": "address"
            },
            {
              "internalType": "address",
              "name": "studentWallet",
              "type": "address"
            },
            {
              "internalType": "uint256",
              "name": "issuedAt",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "graduationYear",
              "type": "uint256"
            },
            {
              "internalType": "bool",
              "name": "isRevoked",
              "type": "bool"
            }
          ],
          "internalType": "struct DACVS.Certificate",
          "name": "",
          "type": "tuple"
        },
        {
          "internalType": "bool",
          "name": "found",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "certId",
          "type": "uint256"
        }
      ],
      "name": "verifyCertificate",
      "outputs": [
        {
          "components": [
            {
              "internalType": "uint256",
              "name": "id",
              "type": "uint256"
            },
            {
              "internalType": "string",
              "name": "studentName",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "degree",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "program",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "institution",
              "type": "string"
            },
            {
              "internalType": "string",
              "name": "ipfsHash",
              "type": "string"
            },
            {
              "internalType": "address",
              "name": "issuedBy",
              "type": "address"
            },
            {
              "internalType": "address",
              "name": "studentWallet",
              "type": "address"
            },
            {
              "internalType": "uint256",
              "name": "issuedAt",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "graduationYear",
              "type": "uint256"
            },
            {
              "internalType": "bool",
              "name": "isRevoked",
              "type": "bool"
            }
          ],
          "internalType": "struct DACVS.Certificate",
          "name": "",
          "type": "tuple"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    }
  ]
};

// Export for use in other files
if (typeof module !== 'undefined') module.exports = DACVS_CONFIG;
